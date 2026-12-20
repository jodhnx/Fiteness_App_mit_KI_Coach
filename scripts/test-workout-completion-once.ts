/**
 * Two parallel completions may create only one XP row, one streak step and one record.
 * Isolated test database only.
 */
export {};

const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase|amazonaws|pooler/i.test(url)
) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { finishWorkoutOnce } = await import("../src/lib/workout-completion");
  const { computePRUpdates } = await import("../src/lib/workout-metrics");

  let failed = 0;
  function assert(name: string, cond: boolean, detail?: unknown) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name, detail ?? "");
      return;
    }
    console.log("OK  ", name);
  }

  const email = "completion-once@example.test";
  await prisma.user.deleteMany({ where: { email } });
  await prisma.exerciseLibrary.deleteMany({ where: { slug: "completion-once-squat" } });
  const user = await prisma.user.create({ data: { email, name: "Completion" } });
  const exercise = await prisma.exerciseLibrary.create({
    data: {
      slug: "completion-once-squat",
      name: "Abschluss-Kniebeuge",
      muscleGroup: "LEGS",
      difficulty: "BEGINNER",
      description: "Synthetisch",
      instructions: "Test",
      equipment: "BARBELL",
      primaryMuscles: ["Quadrizeps"],
      secondaryMuscles: [],
    },
  });
  const session = await prisma.workoutSession.create({
    data: { userId: user.id, name: "Abschluss", status: "IN_PROGRESS" },
  });
  await prisma.workoutSet.create({
    data: {
      workoutSessionId: session.id,
      exerciseLibraryId: exercise.id,
      exerciseName: "Abschluss-Kniebeuge",
      setNumber: 1,
      reps: 5,
      weightKg: 100,
      completed: true,
    },
  });

  async function completeLikeTheRoute() {
    const completed = await finishWorkoutOnce({
      userId: user.id,
      sessionId: session.id,
      completedAt: new Date(),
      durationSec: 600,
      caloriesBurned: null,
    });
    if (!completed) return false;
    const updates = computePRUpdates(
      completed.sets.map((set) => ({
        exerciseLibraryId: set.exerciseLibraryId,
        exerciseName: set.exerciseName,
        setNumber: set.setNumber,
        reps: set.reps,
        weightKg: set.weightKg,
        completed: set.completed,
      })),
      []
    );
    for (const pr of updates) {
      await prisma.personalRecord.upsert({
        where: {
          userId_exerciseLibraryId_recordType: {
            userId: user.id,
            exerciseLibraryId: pr.exerciseLibraryId,
            recordType: pr.recordType,
          },
        },
        create: {
          userId: user.id,
          exerciseLibraryId: pr.exerciseLibraryId,
          recordType: pr.recordType,
          value: pr.value,
          reps: pr.reps,
          weightKg: pr.weightKg,
          sessionId: session.id,
        },
        update: { value: pr.value, sessionId: session.id },
      });
    }
    return true;
  }
  const results = await Promise.all([completeLikeTheRoute(), completeLikeTheRoute()]);
  const xp = await prisma.xPTransaction.count({
    where: { userId: user.id, reason: "xp:workout-completed" },
  });
  const streak = await prisma.trainingStreak.findUnique({ where: { userId: user.id } });
  const records = await prisma.personalRecord.count({ where: { userId: user.id } });
  const sessions = await prisma.workoutSession.count({
    where: { id: session.id, status: "COMPLETED" },
  });

  assert("one completion wins", results.filter(Boolean).length === 1);
  assert("one xp award", xp === 1);
  assert("streak counts one day", streak?.currentDays === 1);
  assert("one session row", sessions === 1);
  assert("records are written once", records >= 1 && records <= 4);

  await prisma.user.delete({ where: { id: user.id } });
  await prisma.exerciseLibrary.delete({ where: { id: exercise.id } });

  if (failed) process.exit(1);
  console.log("\ncompletion once tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
