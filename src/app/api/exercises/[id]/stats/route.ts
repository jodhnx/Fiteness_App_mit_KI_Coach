import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isWorkingSet, setVolume } from "@/lib/workout-metrics";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { subDays, format } from "date-fns";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;

    const exerciseRow = await prisma.exerciseLibrary.findUnique({ where: { id } });
    if (!exerciseRow) return jsonError("Übung nicht gefunden", 404);
    const { withResolvedExerciseImage } = await import("@/lib/exercise-images");
    const exercise = withResolvedExerciseImage(exerciseRow);

    const range = req.nextUrl.searchParams.get("range");
    const since =
      range === "day"
        ? subDays(new Date(), 1)
        : range === "week"
          ? subDays(new Date(), 7)
          : range === "month"
            ? subDays(new Date(), 30)
            : range === "year"
              ? subDays(new Date(), 365)
              : range === "all"
                ? new Date(0)
                : subDays(new Date(), 30);
    const sets = await prisma.workoutSet.findMany({
      where: {
        exerciseLibraryId: id,
        completed: true,
        session: {
          userId: session.user.id,
          status: "COMPLETED",
          completedAt: { gte: since },
        },
      },
      include: { session: true },
      orderBy: { session: { completedAt: "asc" } },
    });

    const sessions = new Set(sets.filter((s) => isWorkingSet(s.setKind)).map((s) => s.workoutSessionId));
    const prs = await prisma.personalRecord.findMany({
      where: { userId: session.user.id, exerciseLibraryId: id },
    });

    const working = sets.filter((set) => isWorkingSet(set.setKind));
    const byWeek = new Map<string, { volume: number; maxWeight: number }>();
    for (const set of working) {
      const wk = format(set.session.completedAt ?? new Date(), "yyyy-'W'ww");
      const cur = byWeek.get(wk) ?? { volume: 0, maxWeight: 0 };
      cur.volume += setVolume(set.reps, set.weightKg);
      cur.maxWeight = Math.max(cur.maxWeight, set.weightKg ?? 0);
      byWeek.set(wk, cur);
    }

    const progressChart = Array.from(byWeek.entries()).map(([label, v]) => ({
      label,
      volume: Math.round(v.volume),
      maxWeight: v.maxWeight,
    }));

    const ratingAgg = await prisma.exerciseRating.aggregate({
      where: { exerciseLibraryId: id },
      _avg: { rating: true },
      _count: true,
    });

    const lastSet = sets.length > 0 ? sets[sets.length - 1] : null;

    return jsonOk({
      exercise,
      frequency: sessions.size,
      totalSets: sets.length,
      bestWeight: prs.find((p) => p.recordType === "MAX_WEIGHT")?.value ?? null,
      bestVolume: prs.find((p) => p.recordType === "MAX_VOLUME")?.value ?? null,
      estimated1RM: prs.find((p) => p.recordType === "ESTIMATED_1RM")?.value ?? null,
      lastPerformance: lastSet
        ? {
            weightKg: lastSet.weightKg,
            reps: lastSet.reps,
            completedAt: lastSet.session.completedAt,
          }
        : null,
      progressChart,
      ratingAvg: ratingAgg._avg.rating,
      ratingCount: ratingAgg._count,
      popularity: exercise.usageCount,
    });
  } catch (e) {
    return handleApiError(e);
  }
}
