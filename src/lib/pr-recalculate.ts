import { prisma } from "@/lib/prisma";
import { computePRUpdates } from "@/lib/workout-metrics";

/**
 * Fill-forward PRs from completed history.
 * Never deletes and never lowers an existing record — only inserts missing /
 * higher values so old cross-exercise bugs get corrected safely.
 */
export async function upsertMissingPersonalRecords(userId: string): Promise<number> {
  const sets = await prisma.workoutSet.findMany({
    where: {
      completed: true,
      exerciseLibraryId: { not: null },
      session: { userId, status: "COMPLETED" },
    },
    select: {
      exerciseLibraryId: true,
      exerciseName: true,
      setNumber: true,
      reps: true,
      weightKg: true,
      completed: true,
      setKind: true,
    },
    take: 1500,
    orderBy: { id: "asc" },
  });

  const existing = await prisma.personalRecord.findMany({
    where: { userId },
    select: { recordType: true, value: true, exerciseLibraryId: true },
  });

  const updates = computePRUpdates(sets, existing);
  for (const pr of updates) {
    await prisma.personalRecord.upsert({
      where: {
        userId_exerciseLibraryId_recordType: {
          userId,
          exerciseLibraryId: pr.exerciseLibraryId,
          recordType: pr.recordType,
        },
      },
      create: {
        userId,
        exerciseLibraryId: pr.exerciseLibraryId,
        recordType: pr.recordType,
        value: pr.value,
        reps: pr.reps,
        weightKg: pr.weightKg,
      },
      update: {
        value: pr.value,
        reps: pr.reps,
        weightKg: pr.weightKg,
        achievedAt: new Date(),
      },
    });
  }
  return updates.length;
}

/** Recompute one exercise from completed working sets. Corrections may lower a record. */
export async function recalculateExerciseRecords(
  userId: string,
  exerciseLibraryId: string
): Promise<void> {
  const sets = await prisma.workoutSet.findMany({
    where: {
      exerciseLibraryId,
      completed: true,
      setKind: { not: "WARMUP" },
      session: { userId, status: "COMPLETED" },
    },
    select: { reps: true, weightKg: true },
  });

  let maxWeight = 0;
  let maxVol = 0;
  let maxReps = 0;
  let best1rm = 0;
  let repsAtMax: number | null = null;
  let weightFor1rm: number | null = null;
  let repsFor1rm: number | null = null;

  for (const set of sets) {
    const weight = set.weightKg ?? 0;
    const reps = set.reps ?? 0;
    if (weight > maxWeight) {
      maxWeight = weight;
      repsAtMax = reps > 0 ? reps : null;
    }
    maxVol = Math.max(maxVol, weight * reps);
    if (reps > maxReps) maxReps = reps;
    const e1 = reps === 1 ? weight : weight > 0 && reps > 0 ? weight * (1 + reps / 30) : 0;
    if (e1 > best1rm) {
      best1rm = Math.round(e1 * 10) / 10;
      weightFor1rm = weight;
      repsFor1rm = reps;
    }
  }

  const rows: { recordType: "MAX_WEIGHT" | "MAX_VOLUME" | "MAX_REPS" | "ESTIMATED_1RM"; value: number; reps: number | null; weightKg: number | null }[] = [
    { recordType: "MAX_WEIGHT", value: maxWeight, reps: repsAtMax, weightKg: maxWeight || null },
    { recordType: "MAX_VOLUME", value: maxVol, reps: null, weightKg: null },
    { recordType: "MAX_REPS", value: maxReps, reps: maxReps || null, weightKg: null },
    { recordType: "ESTIMATED_1RM", value: best1rm, reps: repsFor1rm, weightKg: weightFor1rm },
  ];

  for (const row of rows) {
    if (row.value <= 0) {
      await prisma.personalRecord.deleteMany({
        where: { userId, exerciseLibraryId, recordType: row.recordType },
      });
      continue;
    }
    await prisma.personalRecord.upsert({
      where: {
        userId_exerciseLibraryId_recordType: {
          userId,
          exerciseLibraryId,
          recordType: row.recordType,
        },
      },
      create: {
        userId,
        exerciseLibraryId,
        recordType: row.recordType,
        value: row.value,
        reps: row.reps,
        weightKg: row.weightKg,
      },
      update: {
        value: row.value,
        reps: row.reps,
        weightKg: row.weightKg,
        achievedAt: new Date(),
      },
    });
  }
}
