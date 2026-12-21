/**
 * Temporary synthetic profile on the isolated test database.
 * Restores the previous profile afterwards.
 */
export {};

const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase/i.test(url)
) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { computeProfileTargets } = await import("../src/lib/calorie-target");
  let failed = 0;
  function assert(name: string, cond: boolean) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name);
      return;
    }
    console.log("OK  ", name);
  }

  const profile = await prisma.profile.findFirst();
  if (!profile) {
    console.error("REFUSED: no local profile");
    process.exit(1);
  }
  const original = { ...profile };
  try {
    const synthetic = {
      ...profile,
      age: 30,
      weightKg: 80,
      heightCm: 180,
      gender: "MALE" as const,
      activityLevel: "MODERATE" as const,
      trainingGoal: "GENERAL_FITNESS" as const,
      nutritionGoal: "MAINTENANCE" as const,
      workoutDaysPerWeek: 3,
    };
    const maintain = computeProfileTargets(synthetic);
    const cut = computeProfileTargets({ ...synthetic, nutritionGoal: "FAT_LOSS" });
    const gain = computeProfileTargets({ ...synthetic, nutritionGoal: "MUSCLE_GAIN" });
    assert("synthetic targets exist", Boolean(maintain && cut && gain));
    if (!maintain || !cut || !gain) return;

    await prisma.profile.update({
      where: { userId: profile.userId },
      data: {
        age: 30,
        weightKg: 80,
        heightCm: 180,
        gender: "MALE",
        activityLevel: "MODERATE",
        trainingGoal: "GENERAL_FITNESS",
        nutritionGoal: "FAT_LOSS",
        workoutDaysPerWeek: 3,
        calorieTarget: cut.calorieTarget,
        proteinTargetG: cut.proteinTargetG,
        carbsTargetG: cut.carbsTargetG,
        fatTargetG: cut.fatTargetG,
        bmi: cut.bmi,
      },
    });
    const storedCut = await prisma.profile.findUnique({ where: { userId: profile.userId } });
    assert("cut stored from central calculation", storedCut?.calorieTarget === cut.calorieTarget);

    await prisma.profile.update({
      where: { userId: profile.userId },
      data: {
        nutritionGoal: "MUSCLE_GAIN",
        calorieTarget: gain.calorieTarget,
        proteinTargetG: gain.proteinTargetG,
        carbsTargetG: gain.carbsTargetG,
        fatTargetG: gain.fatTargetG,
      },
    });
    const storedGain = await prisma.profile.findUnique({ where: { userId: profile.userId } });
    assert("gain stored from central calculation", storedGain?.calorieTarget === gain.calorieTarget);
    assert("gain differs from cut", gain.calorieTarget !== cut.calorieTarget);
  } finally {
    await prisma.profile.update({
      where: { userId: profile.userId },
      data: {
        age: original.age,
        weightKg: original.weightKg,
        heightCm: original.heightCm,
        gender: original.gender,
        activityLevel: original.activityLevel,
        trainingGoal: original.trainingGoal,
        nutritionGoal: original.nutritionGoal,
        workoutDaysPerWeek: original.workoutDaysPerWeek,
        calorieTarget: original.calorieTarget,
        proteinTargetG: original.proteinTargetG,
        carbsTargetG: original.carbsTargetG,
        fatTargetG: original.fatTargetG,
        bmi: original.bmi,
      },
    });
    const restored = await prisma.profile.findUnique({ where: { userId: profile.userId } });
    assert("original profile restored", restored?.age === original.age && restored?.nutritionGoal === original.nutritionGoal);
    await prisma.$disconnect();
  }
  if (failed) process.exit(1);
  console.log("\ngoal switch db tests passed");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
