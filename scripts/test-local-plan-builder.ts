/** Profile checks for the local plan builder. Isolated test database only. */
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
  const { buildLocalPlan } = await import("../src/lib/local-plan-builder");
  const rows = await prisma.exerciseLibrary.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      muscleGroup: true,
      equipment: true,
      catalogMeta: { select: { trainingCategory: true, trainingLocations: true, payload: true } },
    },
  });
  const exercises = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    muscleGroup: row.muscleGroup,
    equipment: row.equipment,
    trainingCategory: row.catalogMeta?.trainingCategory ?? null,
    trainingLocations: row.catalogMeta?.trainingLocations ?? [],
    movementPattern: null,
  }));

  const before = await prisma.workoutPlan.count();
  const profileA = buildLocalPlan(exercises, {
    goal: "MUSCLE_GAIN",
    experience: "INTERMEDIATE",
    strengthDays: 3,
    durationMinutes: 60,
    equipment: "GYM",
    location: "GYM",
    upperDays: 2,
    lowerDays: 1,
    runDays: 2,
    excluded: [],
    preferredSlugs: [],
    focusMuscles: [],
  });
  const profileB = buildLocalPlan(exercises, {
    goal: "GENERAL_FITNESS",
    experience: "BEGINNER",
    strengthDays: 2,
    durationMinutes: 30,
    equipment: "CALISTHENICS",
    location: "HOME",
    upperDays: 0,
    lowerDays: 0,
    runDays: 0,
    excluded: ["machine"],
    preferredSlugs: [],
    focusMuscles: [],
  });
  const again = buildLocalPlan(exercises, {
    goal: "MUSCLE_GAIN",
    experience: "INTERMEDIATE",
    strengthDays: 3,
    durationMinutes: 60,
    equipment: "GYM",
    location: "GYM",
    upperDays: 2,
    lowerDays: 1,
    runDays: 2,
    excluded: [],
    preferredSlugs: [],
    focusMuscles: [],
  });

  const aStrength = profileA.days.filter((day) => day.kind === "strength");
  const aRuns = profileA.days.filter((day) => day.kind === "run");
  const bBodyweight = profileB.days.every((day) =>
    day.exercises.every((exercise) => {
      const source = exercises.find((row) => row.id === exercise.exerciseLibraryId);
      return source?.equipment === "BODYWEIGHT" || source?.equipment === "NONE";
    })
  );
  const bTime = profileB.days.every((day) => day.estimatedMinutes <= 30);
  const noWeights = [...profileA.days, ...profileB.days].every((day) =>
    day.exercises.every((exercise) => exercise.startWeightKg === null)
  );
  const stable = JSON.stringify(profileA.days.map((day) => day.exercises.map((ex) => ex.slug))) ===
    JSON.stringify(again.days.map((day) => day.exercises.map((ex) => ex.slug)));
  const after = await prisma.workoutPlan.count();

  const result = {
    aOk: profileA.ok,
    aStrength: aStrength.length,
    aRuns: aRuns.length,
    aUpper: aStrength.filter((day) => day.name.startsWith("Oberkörper")).length,
    aLower: aStrength.filter((day) => day.name.startsWith("Unterkörper")).length,
    bOk: profileB.ok,
    bDays: profileB.days.length,
    bBodyweight,
    bTime,
    noWeights,
    stable,
    plansUnchanged: before === after,
  };
  console.log(JSON.stringify(result));
  await prisma.$disconnect();
  if (
    !result.aOk ||
    result.aStrength !== 3 ||
    result.aRuns !== 2 ||
    result.aUpper !== 2 ||
    result.aLower !== 1 ||
    !result.bOk ||
    result.bDays !== 2 ||
    !result.bBodyweight ||
    !result.bTime ||
    !result.noWeights ||
    !result.stable ||
    !result.plansUnchanged
  ) {
    process.exit(1);
  }
}

main();
