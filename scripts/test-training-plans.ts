/**
 * Synthetic training plans on the isolated test database.
 * Run only with ALLOW_LOCAL_DATABASE=true and the loopback test database.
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
  const { pickNextOpenPlanDay } = await import("../src/lib/plan-next-day");
  const { sessionCompletedVolume, shouldApplyCompletionRewards, computePRUpdates } = await import(
    "../src/lib/workout-metrics"
  );
  const { remainingRestSec, startRest, pauseRest, resumeRest } = await import(
    "../src/lib/live-rest-timer"
  );
  const { mergeLiveSession } = await import("../src/lib/live-session-draft");
  const { computeAvgSpeedKmh } = await import("../src/lib/activity-service");

  let failed = 0;
  function assert(name: string, cond: boolean, detail?: unknown) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name, detail ?? "");
      return;
    }
    console.log("OK  ", name);
  }

  assert(
    "completed volume ignores an open set",
    sessionCompletedVolume([
      { completed: true, reps: 8, weightKg: 60 },
      { completed: true, reps: 6, weightKg: 65 },
      { completed: false, reps: 10, weightKg: 100 },
    ]) === 870
  );
  assert("rewards only from an open session", shouldApplyCompletionRewards("IN_PROGRESS"));
  assert("completed session does not reward again", !shouldApplyCompletionRewards("COMPLETED"));
  assert("cancelled session does not reward", !shouldApplyCompletionRewards("CANCELLED"));

  const started = startRest(90, 1_000);
  assert("rest after 35 seconds", remainingRestSec(started, 1_000 + 35_000) === 55);
  const paused = pauseRest(started, 1_000 + 35_000);
  assert("paused rest stays at 55 seconds", remainingRestSec(paused, 1_000 + 90_000) === 55);
  const resumed = resumeRest(paused, 2_000);
  assert("resumed rest does not go negative", remainingRestSec(resumed, 2_000 + 55_000) === 0);

  const merged = mergeLiveSession(
    {
      id: "session-1",
      name: "Tag",
      startedAt: "2026-06-01T10:00:00.000Z",
      sets: [
        {
          id: "temp-set-1",
          exerciseLibraryId: null,
          exerciseName: "Kniebeuge",
          setNumber: 1,
          reps: 9,
          weightKg: 62.5,
          rpe: 8,
          restSeconds: 90,
          completed: true,
          notes: null,
          saveState: "pending",
        },
      ],
    },
    {
      id: "session-1",
      name: "Tag",
      startedAt: "2026-06-01T10:00:00.000Z",
      sets: [
        {
          id: "temp-set-1",
          exerciseLibraryId: null,
          exerciseName: "Kniebeuge",
          setNumber: 1,
          reps: 8,
          weightKg: 60,
          rpe: null,
          restSeconds: 90,
          completed: false,
          notes: null,
        },
      ],
    }
  );
  assert(
    "pending local set wins once and is not duplicated",
    merged.sets.length === 1 && merged.sets[0]?.reps === 9 && merged.sets[0]?.weightKg === 62.5
  );
  const prs = computePRUpdates(
    [
      {
        exerciseLibraryId: "c123456789",
        exerciseName: "Kniebeuge",
        setNumber: 1,
        reps: 5,
        weightKg: 100,
        completed: true,
      },
      {
        exerciseLibraryId: "c123456789",
        exerciseName: "Kniebeuge",
        setNumber: 2,
        reps: 5,
        weightKg: 90,
        completed: true,
      },
    ],
    [{ recordType: "MAX_WEIGHT", value: 100, exerciseLibraryId: "c123456789" }]
  );
  assert(
    "equal max weight is not a new record",
    prs.every((pr) => pr.recordType !== "MAX_WEIGHT")
  );
  assert("five kilometres in thirty minutes is 10 km/h", computeAvgSpeedKmh(5000, 1800) === 10);
  assert("missing distance has no invented speed", computeAvgSpeedKmh(undefined, 1800) == null);

  const next = pickNextOpenPlanDay(
    [
      { id: "d1", name: "Push", dayOrder: 0, exerciseCount: 2 },
      { id: "d2", name: "Pull", dayOrder: 1, exerciseCount: 2 },
      { id: "rest", name: "Ruhe", dayOrder: 2, exerciseCount: 0 },
    ],
    new Set(["d1"])
  );
  assert("next open day skips rest and completed days", next?.id === "d2");

  const emailA = "train-plan-a@example.test";
  const emailB = "train-plan-b@example.test";
  await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
  await prisma.exerciseLibrary.deleteMany({
    where: { slug: { in: ["train-test-squat", "train-test-press"] } },
  });
  const userA = await prisma.user.create({ data: { email: emailA, name: "Train A" } });
  const userB = await prisma.user.create({ data: { email: emailB, name: "Train B" } });
  const squat = await prisma.exerciseLibrary.create({
    data: {
      slug: "train-test-squat",
      name: "Kniebeuge",
      muscleGroup: "LEGS",
      difficulty: "BEGINNER",
      description: "Synthetische Kniebeuge",
      instructions: "Test",
      equipment: "BARBELL",
      primaryMuscles: ["Quadrizeps"],
      secondaryMuscles: [],
    },
  });
  const press = await prisma.exerciseLibrary.create({
    data: {
      slug: "train-test-press",
      name: "Überkopfdrücken",
      muscleGroup: "SHOULDERS",
      difficulty: "BEGINNER",
      description: "Synthetisches Drücken",
      instructions: "Test",
      equipment: "DUMBBELL",
      primaryMuscles: ["Schultern"],
      secondaryMuscles: [],
    },
  });

  const created = await prisma.workoutPlan.create({
    data: {
      userId: userA.id,
      name: "Syntheseplan",
      template: "CUSTOM",
      isActive: true,
      days: {
        create: [
          {
            name: "Tag 1",
            dayOrder: 0,
            exercises: {
              create: [
                {
                  exerciseLibraryId: squat.id,
                  orderIndex: 0,
                  targetSets: 3,
                  targetReps: "8-12",
                  restSeconds: 90,
                },
              ],
            },
          },
          {
            name: "Tag 2",
            dayOrder: 1,
            exercises: {
              create: [
                {
                  exerciseLibraryId: squat.id,
                  orderIndex: 0,
                  targetSets: 4,
                  targetReps: "6",
                  restSeconds: 120,
                },
                {
                  exerciseLibraryId: press.id,
                  orderIndex: 1,
                  targetSets: 3,
                  targetReps: "10",
                  restSeconds: 60,
                },
              ],
            },
          },
        ],
      },
    },
    include: { days: { include: { exercises: true } } },
  });

  const reloaded = await prisma.workoutPlan.findFirst({
    where: { id: created.id, userId: userA.id },
    include: {
      days: { orderBy: { dayOrder: "asc" }, include: { exercises: { orderBy: { orderIndex: "asc" } } } },
    },
  });
  const day2 = reloaded?.days[1];
  assert(
    "plan reloads with sets, reps and rest",
    reloaded?.name === "Syntheseplan" &&
      reloaded.days.length === 2 &&
      day2?.exercises[0]?.targetSets === 4 &&
      day2.exercises[0]?.targetReps === "6" &&
      day2.exercises[0]?.restSeconds === 120 &&
      day2.exercises[1]?.orderIndex === 1
  );
  const foreign = await prisma.workoutPlan.findFirst({
    where: { id: created.id, userId: userB.id },
  });
  assert("other user cannot read the plan", foreign == null);

  const firstExercise = day2?.exercises[0];
  const secondExercise = day2?.exercises[1];
  if (firstExercise && secondExercise) {
    await prisma.workoutExercise.update({
      where: { id: firstExercise.id },
      data: { orderIndex: 1 },
    });
    await prisma.workoutExercise.update({
      where: { id: secondExercise.id },
      data: { orderIndex: 0, targetReps: "12" },
    });
  }
  const edited = await prisma.workoutPlan.findFirst({
    where: { id: created.id, userId: userA.id },
    include: {
      days: { orderBy: { dayOrder: "asc" }, include: { exercises: { orderBy: { orderIndex: "asc" } } } },
    },
  });
  assert(
    "reordered day persists",
    edited?.days[1]?.exercises[0]?.exerciseLibraryId === press.id &&
      edited.days[1]?.exercises[0]?.targetReps === "12"
  );

  const umlaut = await prisma.exerciseLibrary.findMany({
    where: { name: { contains: "Über", mode: "insensitive" }, slug: "train-test-press" },
  });
  const legs = await prisma.exerciseLibrary.findMany({
    where: { slug: "train-test-squat", muscleGroup: "LEGS", equipment: "BARBELL" },
  });
  assert("umlaut search finds the press", umlaut.length === 1);
  assert("muscle and equipment filter finds the squat", legs.length === 1);

  const { loadNextWorkoutForUser } = await import("../src/lib/plan-next-day");
  const home = await loadNextWorkoutForUser(userA.id);
  assert("active plan supplies the first training day", home?.dayName === "Tag 1" && home.planId === created.id);

  const live = await prisma.workoutSession.create({
    data: {
      userId: userA.id,
      workoutPlanId: created.id,
      workoutDayId: reloaded?.days[0]?.id,
      name: "Tag 1",
      status: "IN_PROGRESS",
    },
  });
  const set = await prisma.workoutSet.create({
    data: {
      workoutSessionId: live.id,
      exerciseLibraryId: squat.id,
      exerciseName: "Kniebeuge",
      setNumber: 1,
      reps: 8,
      weightKg: 62.5,
      rpe: 8,
      completed: true,
    },
  });
  await prisma.workoutSet.update({
    where: { id: set.id },
    data: { reps: 9, weightKg: 62.5 },
  });
  const saved = await prisma.workoutSet.findFirst({ where: { id: set.id, workoutSessionId: live.id } });
  assert("set reload keeps 9 reps, 62.5 kg and RPE 8", saved?.reps === 9 && saved.weightKg === 62.5 && saved.rpe === 8);

  const [firstClaim, secondClaim] = await Promise.all([
    prisma.workoutSession.updateMany({
      where: { id: live.id, userId: userA.id, status: "IN_PROGRESS" },
      data: { status: "COMPLETED", completedAt: new Date() },
    }),
    prisma.workoutSession.updateMany({
      where: { id: live.id, userId: userA.id, status: "IN_PROGRESS" },
      data: { status: "COMPLETED", completedAt: new Date() },
    }),
  ]);
  assert("only one completion claim succeeds", firstClaim.count + secondClaim.count === 1);
  const completedRows = await prisma.workoutSession.count({
    where: { id: live.id, status: "COMPLETED" },
  });
  assert("completion does not duplicate the session", completedRows === 1);

  const cancelled = await prisma.workoutSession.create({
    data: { userId: userA.id, name: "Abbruch", status: "IN_PROGRESS" },
  });
  await prisma.workoutSession.update({
    where: { id: cancelled.id },
    data: { status: "CANCELLED" },
  });
  const cancelClaim = await prisma.workoutSession.updateMany({
    where: { id: cancelled.id, status: "IN_PROGRESS" },
    data: { status: "COMPLETED" },
  });
  assert("cancelled session cannot be completed", cancelClaim.count === 0);

  class Probe extends Error {
    constructor(readonly detail: Record<string, unknown>) {
      super("rollback");
    }
  }
  let probe: Record<string, unknown> | null = null;
  try {
    await prisma.$transaction(async (tx) => {
      const plan = await tx.workoutPlan.create({
        data: { userId: userA.id, name: "Löschprobe", template: "CUSTOM" },
      });
      const day = await tx.workoutDay.create({
        data: { workoutPlanId: plan.id, name: "Historie", dayOrder: 0 },
      });
      const session = await tx.workoutSession.create({
        data: {
          userId: userA.id,
          workoutPlanId: plan.id,
          workoutDayId: day.id,
          name: "Abgeschlossen",
          status: "COMPLETED",
          completedAt: new Date(),
        },
      });
      await tx.workoutSet.create({
        data: {
          workoutSessionId: session.id,
          exerciseName: "Kniebeuge",
          setNumber: 1,
          reps: 5,
          weightKg: 100,
          completed: true,
        },
      });
      let outcome = "deleted";
      try {
        await tx.workoutPlan.delete({ where: { id: plan.id } });
      } catch {
        outcome = "rejected";
      }
      const sessionAfter = await tx.workoutSession.findUnique({ where: { id: session.id } });
      const setAfter = await tx.workoutSet.count({ where: { workoutSessionId: session.id } });
      throw new Probe({
        outcome,
        sessionExists: sessionAfter != null,
        sessionPlanId: sessionAfter?.workoutPlanId ?? null,
        sessionDayId: sessionAfter?.workoutDayId ?? null,
        sets: setAfter,
      });
    });
  } catch (error) {
    if (error instanceof Probe) probe = error.detail;
    else throw error;
  }
  assert(
    "completed session survives plan deletion",
    probe?.outcome === "deleted" &&
      probe.sessionExists === true &&
      probe.sessionPlanId == null &&
      probe.sessionDayId == null &&
      probe.sets === 1,
    probe
  );

  const manual = await prisma.enduranceActivity.create({
    data: {
      userId: userA.id,
      type: "RUNNING",
      durationSec: 1800,
      distanceM: 5000,
      notes: "manuell",
    },
  });
  const imported = await prisma.enduranceActivity.create({
    data: {
      userId: userA.id,
      type: "RUNNING",
      durationSec: 1800,
      distanceM: 5000,
      sourceProvider: "HEALTH_AUTO_EXPORT",
      externalId: "train-import-1",
    },
  });
  assert(
    "manual and imported cardio stay distinct",
    manual.sourceProvider == null && imported.sourceProvider === "HEALTH_AUTO_EXPORT"
  );

  await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });
  await prisma.exerciseLibrary.deleteMany({
    where: { slug: { in: ["train-test-squat", "train-test-press"] } },
  });

  if (failed) process.exit(1);
  console.log("\ntraining plan tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
