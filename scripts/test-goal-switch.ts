/**
 * Goal switch uses the same calorie and macro functions as onboarding.
 * Database writes only on the isolated test database, and original values are restored.
 */
import { previewTargetsFromForm } from "../src/lib/calorie-target";
import { generateLocalCoachReply } from "../src/lib/coach-engine";

let failed = 0;
function assert(name: string, cond: boolean, detail?: unknown) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
    return;
  }
  console.log("OK  ", name);
}

const base = {
  age: 30,
  weightKg: 80,
  heightCm: 180,
  gender: "MALE",
  activityLevel: "MODERATE" as const,
  trainingGoal: "GENERAL_FITNESS" as const,
  workoutDaysPerWeek: 3,
};

const gain = previewTargetsFromForm({ ...base, nutritionGoal: "MUSCLE_GAIN" });
const cut = previewTargetsFromForm({ ...base, nutritionGoal: "FAT_LOSS" });
const maintain = previewTargetsFromForm({ ...base, nutritionGoal: "MAINTENANCE" });
assert("gain preview exists", Boolean(gain && cut && maintain));
assert("cut calories below maintenance", Boolean(cut && maintain && cut.calorieTarget < maintain.calorieTarget));
assert("gain calories above maintenance", Boolean(gain && maintain && gain.calorieTarget > maintain.calorieTarget));
assert("macros present", Boolean(cut && cut.proteinTargetG > 0 && cut.carbsTargetG > 0 && cut.fatTargetG > 0));

const coach = generateLocalCoachReply({
  message: "Wie viele Kalorien habe ich noch?",
  contextText: `Kalorienziel: ${cut?.calorieTarget}\nKalorien übrig: ${(cut?.calorieTarget ?? 0) - 500}\nProteinziel: ${cut?.proteinTargetG} g`,
});
assert("coach sees the cut target", coach.message.includes(String(cut?.calorieTarget)));

async function dbCheck() {
  const url = process.env.DATABASE_URL ?? "";
  if (
    process.env.ALLOW_LOCAL_DATABASE !== "true" ||
    !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
    /supabase/i.test(url)
  ) {
    console.log("SKIP db goal switch, isolated database not selected");
    return;
  }
  const { prisma } = await import("../src/lib/prisma");
  const { computeProfileTargets } = await import("../src/lib/calorie-target");
  const profiles = await prisma.profile.findMany({
    where: { age: { not: null }, weightKg: { not: null }, heightCm: { not: null } },
    take: 2,
    orderBy: { userId: "asc" },
  });
  if (profiles.length < 1) {
    console.log("SKIP no local profile");
    await prisma.$disconnect();
    return;
  }
  const first = profiles[0]!;
  const second = profiles[1] ?? null;
  const secondBefore = second
    ? { goal: second.nutritionGoal, calories: second.calorieTarget, protein: second.proteinTargetG }
    : null;
  const original = {
    nutritionGoal: first.nutritionGoal,
    trainingGoal: first.trainingGoal,
    calorieTarget: first.calorieTarget,
    proteinTargetG: first.proteinTargetG,
    carbsTargetG: first.carbsTargetG,
    fatTargetG: first.fatTargetG,
    bmi: first.bmi,
  };
  try {
    for (const goal of ["MUSCLE_GAIN", "FAT_LOSS", "MAINTENANCE", "MUSCLE_GAIN"] as const) {
      const next = { ...first, nutritionGoal: goal };
      const computed = computeProfileTargets(next);
      assert(`computed ${goal}`, Boolean(computed));
      if (!computed) continue;
      await prisma.profile.update({
        where: { userId: first.userId },
        data: {
          nutritionGoal: goal,
          calorieTarget: computed.calorieTarget,
          proteinTargetG: computed.proteinTargetG,
          carbsTargetG: computed.carbsTargetG,
          fatTargetG: computed.fatTargetG,
          bmi: computed.bmi,
        },
      });
      const stored = await prisma.profile.findUnique({ where: { userId: first.userId } });
      assert(
        `stored ${goal} matches calculation`,
        stored?.calorieTarget === computed.calorieTarget &&
          stored.proteinTargetG === computed.proteinTargetG &&
          stored.nutritionGoal === goal
      );
    }
    if (second && secondBefore) {
      const again = await prisma.profile.findUnique({ where: { userId: second.userId } });
      assert(
        "second account unchanged",
        again?.nutritionGoal === secondBefore.goal &&
          again.calorieTarget === secondBefore.calories &&
          again.proteinTargetG === secondBefore.protein
      );
    }
  } finally {
    await prisma.profile.update({
      where: { userId: first.userId },
      data: original,
    });
    await prisma.$disconnect();
  }
}

dbCheck()
  .then(() => {
    if (failed) process.exit(1);
    console.log("\ngoal switch tests passed");
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
