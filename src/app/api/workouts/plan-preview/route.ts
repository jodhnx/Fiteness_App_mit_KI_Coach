import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { buildLocalPlan, type PlanBuilderExercise } from "@/lib/local-plan-builder";

const schema = z.object({
  goal: z.enum(["MUSCLE_GAIN", "STRENGTH_GAIN", "FAT_LOSS", "RECOMP", "GENERAL_FITNESS"]),
  experience: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRO"]),
  strengthDays: z.number().int().min(1).max(6),
  durationMinutes: z.number().int().min(20).max(120),
  equipment: z.enum(["GYM", "HOME_GYM", "DUMBBELLS_ONLY", "CALISTHENICS"]),
  location: z.enum(["GYM", "HOME"]),
  upperDays: z.number().int().min(0).max(6),
  lowerDays: z.number().int().min(0).max(6),
  runDays: z.number().int().min(0).max(4),
  excluded: z.array(z.string().max(40)).max(12).default([]),
  preferredSlugs: z.array(z.string().max(110)).max(12).default([]),
  focusMuscles: z.array(z.string().max(20)).max(6).default([]),
  confirm: z.boolean().optional(),
  activate: z.boolean().optional(),
});

async function loadExercises(): Promise<PlanBuilderExercise[]> {
  const rows = await prisma.exerciseLibrary.findMany({
    where: { isArchived: false },
    select: {
      id: true,
      slug: true,
      name: true,
      muscleGroup: true,
      equipment: true,
      catalogMeta: { select: { trainingCategory: true, trainingLocations: true, payload: true } },
    },
    orderBy: { slug: "asc" },
  });
  return rows.map((row) => {
    const payload = row.catalogMeta?.payload;
    const movement =
      payload && typeof payload === "object" && !Array.isArray(payload) && "movementPattern" in payload
        ? payload.movementPattern
        : null;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      muscleGroup: row.muscleGroup,
      equipment: row.equipment,
      trainingCategory: row.catalogMeta?.trainingCategory ?? null,
      trainingLocations: row.catalogMeta?.trainingLocations ?? [],
      movementPattern: typeof movement === "string" ? movement : null,
    };
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return jsonError("Ungültige Eingabe");

    const exercises = await loadExercises();
    const proposal = buildLocalPlan(exercises, parsed.data);
    if (!parsed.data.confirm) {
      return jsonOk({ proposal, generatedBy: "local_rules", saved: false });
    }
    if (!proposal.ok) return jsonError(proposal.warnings[0] ?? "Plan nicht möglich", 400);

    const ids = proposal.days.flatMap((day) => day.exercises.map((exercise) => exercise.exerciseLibraryId));
    const uniqueIds = [...new Set(ids)];
    const known = await prisma.exerciseLibrary.count({ where: { id: { in: uniqueIds } } });
    if (known !== uniqueIds.length) return jsonError("Unbekannte Übung", 400);

    const activeCount = await prisma.workoutPlan.count({
      where: { userId: session.user.id, isActive: true, archivedAt: null },
    });
    const activate = parsed.data.activate === true || activeCount === 0;

    const plan = await prisma.workoutPlan.create({
      data: {
        userId: session.user.id,
        name: proposal.name,
        template: "CUSTOM",
        description: proposal.rationale.join(" "),
        isActive: activate,
        days: {
          create: proposal.days.map((day, dayOrder) => ({
            name: day.name,
            description: day.kind === "run" ? "Lauf" : null,
            dayOrder,
            exercises: {
              create: day.exercises.map((exercise, orderIndex) => ({
                exerciseLibraryId: exercise.exerciseLibraryId,
                orderIndex,
                targetSets: exercise.targetSets,
                targetReps: exercise.targetReps,
                restSeconds: exercise.restSeconds,
              })),
            },
          })),
        },
      },
      select: { id: true, name: true, isActive: true },
    });

    return jsonOk({ proposal, plan, generatedBy: "local_rules", saved: true }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
