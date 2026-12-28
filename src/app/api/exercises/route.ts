import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { withResolvedExerciseImage } from "@/lib/exercise-images";
import type { EquipmentType, MuscleGroup } from "@prisma/client";
import { ensureExerciseLibrarySeeded } from "@/lib/exercise-seed-runtime";
import { VISIBLE_EXERCISE_WHERE, withVisibleExercises } from "@/lib/exercise-library-query";
import { normalizeCatalogText } from "@/lib/catalog-search";
import {
  exerciseCacheKey,
  getExerciseCache,
  setExerciseCache,
} from "@/lib/exercise-search-cache";

export const maxDuration = 60;

function buildSearchClause(q: string) {
  const normalized = normalizeCatalogText(q);
  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);
  const raw = q.trim();
  if (tokens.length === 0) {
    return {
      OR: [
        { name: { contains: raw, mode: "insensitive" as const } },
        { nameEn: { contains: raw, mode: "insensitive" as const } },
        { slug: { contains: raw, mode: "insensitive" as const } },
        { aliases: { has: raw } },
        { catalogMeta: { searchText: { contains: normalized } } },
      ],
    };
  }
  return {
    AND: tokens.map((t) => ({
      OR: [
        { name: { contains: t, mode: "insensitive" as const } },
        { nameEn: { contains: t, mode: "insensitive" as const } },
        { slug: { contains: t, mode: "insensitive" as const } },
        { catalogMeta: { searchText: { contains: t } } },
      ],
    })),
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    await ensureExerciseLibrarySeeded(prisma);
    const dbCount = await prisma.exerciseLibrary.count({ where: VISIBLE_EXERCISE_WHERE });

    const cacheKey = exerciseCacheKey(req.nextUrl.searchParams, session.user.id);
    const cached = getExerciseCache<{
      exercises: unknown[];
      total: number;
      libraryCount: number;
      seeded: boolean;
    }>(cacheKey);
    if (cached) return jsonOk(cached);

    const q = req.nextUrl.searchParams.get("q") ?? "";
    const muscle = req.nextUrl.searchParams.get("muscle") as MuscleGroup | null;
    const equipment = req.nextUrl.searchParams.get("equipment");
    const difficulty = req.nextUrl.searchParams.get("difficulty");
    const favorites = req.nextUrl.searchParams.get("favorites") === "1";
    const sort = req.nextUrl.searchParams.get("sort") ?? "name";
    const take = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 50), 400);
    const skip = Math.max(0, Number(req.nextUrl.searchParams.get("offset") ?? 0) || 0);
    const location = req.nextUrl.searchParams.get("location");
    const compact = req.nextUrl.searchParams.get("compact") === "1";

    if (favorites) {
      const favs = await prisma.favoriteExercise.findMany({
        where: { userId: session.user.id },
        include: { exercise: true },
        orderBy: { createdAt: "desc" },
      });
      return jsonOk({ exercises: favs.map((f) => withResolvedExerciseImage(f.exercise)) });
    }

    const where = withVisibleExercises({
      AND: [
        muscle ? { muscleGroup: muscle } : {},
        equipment ? { equipment: equipment as EquipmentType } : {},
        difficulty ? { difficulty: difficulty as "BEGINNER" | "INTERMEDIATE" | "ADVANCED" } : {},
        location ? { catalogMeta: { trainingLocations: { has: location } } } : {},
        q ? buildSearchClause(q) : {},
      ],
    });
    const matchedTotal = await prisma.exerciseLibrary.count({ where });
    const exercises = await prisma.exerciseLibrary.findMany({
      where,
      select: {
        id: true,
        slug: true,
        name: true,
        muscleGroup: true,
        difficulty: true,
        description: compact ? false : true,
        instructions: compact ? false : true,
        imageUrl: true,
        equipment: true,
        primaryMuscles: true,
        secondaryMuscles: true,
        isCompound: true,
        usageCount: true,
      },
      orderBy:
        sort === "popularity"
          ? [{ usageCount: "desc" }, { id: "asc" }]
          : [{ name: "asc" }, { id: "asc" }],
      skip,
      take,
    });

    const ids = exercises.map((e) => e.id);
    const ratings = await prisma.exerciseRating.groupBy({
      by: ["exerciseLibraryId"],
      where: { exerciseLibraryId: { in: ids } },
      _avg: { rating: true },
      _count: true,
    });
    const ratingMap = new Map(
      ratings.map((r) => [r.exerciseLibraryId, { avg: r._avg.rating, count: r._count }])
    );
    const favSet = new Set(
      (
        await prisma.favoriteExercise.findMany({
          where: { userId: session.user.id, exerciseLibraryId: { in: ids } },
          select: { exerciseLibraryId: true },
        })
      ).map((f) => f.exerciseLibraryId)
    );

    const enriched = exercises.map((ex) =>
      withResolvedExerciseImage({
        ...ex,
        ratingAvg: ratingMap.get(ex.id)?.avg ?? null,
        ratingCount: ratingMap.get(ex.id)?.count ?? 0,
        popularity: ex.usageCount,
        isFavorite: favSet.has(ex.id),
      })
    );

    const payload = {
      exercises: enriched,
      total: matchedTotal,
      libraryCount: dbCount,
      seeded: dbCount >= 50,
    };
    setExerciseCache(cacheKey, payload);
    return jsonOk(payload);
  } catch (e) {
    return handleApiError(e);
  }
}

const createExerciseSchema = z.object({
  name: z.string().min(2).max(120),
  muscleGroup: z.enum([
    "CHEST",
    "BACK",
    "SHOULDERS",
    "BICEPS",
    "TRICEPS",
    "LEGS",
    "ABS",
    "FOREARMS",
    "CALVES",
    "CARDIO",
  ]),
  equipment: z
    .enum([
      "BARBELL",
      "DUMBBELL",
      "MACHINE",
      "CABLE",
      "BODYWEIGHT",
      "KETTLEBELL",
      "BAND",
      "OTHER",
    ])
    .optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    const body = await req.json();
    const parsed = createExerciseSchema.safeParse(body);
    if (!parsed.success) return jsonError("Ungültige Übungsdaten");

    const slugBase = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);
    const slug = `custom-${session.user.id.slice(0, 8)}-${slugBase}-${Date.now().toString(36)}`;

    const exercise = await prisma.exerciseLibrary.create({
      data: {
        slug,
        name: parsed.data.name.trim(),
        muscleGroup: parsed.data.muscleGroup,
        difficulty: parsed.data.difficulty ?? "INTERMEDIATE",
        equipment: parsed.data.equipment ?? "OTHER",
        description: "Eigene Übung",
        instructions: "Vom Nutzer erstellt.",
        primaryMuscles: [parsed.data.muscleGroup],
        secondaryMuscles: [],
        isCompound: false,
        usageCount: 1,
        catalogSource: "custom",
        isArchived: false,
      },
    });

    return jsonOk({ exercise: { ...exercise, popularity: 1, ratingAvg: null } }, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
