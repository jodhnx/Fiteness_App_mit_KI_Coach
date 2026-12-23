/**
 * Central calorie engine cases.
 * Run: npx tsx scripts/test-calorie-engine.ts
 */
import { computeCaloriePlan } from "../src/lib/calorie-target";
import { calculateMacros } from "../src/lib/nutrition-macros";
import { suggestAdaptiveCalories } from "../src/lib/adaptive-calories";
import { shouldCreditExerciseKcal } from "../src/lib/calorie-mode";
import { kgToLb, lbToKg } from "../src/lib/units";

let failed = 0;
function assert(name: string, cond: boolean, detail?: string) {
  if (cond) console.log("OK  ", name);
  else {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
  }
}

const personA = {
  age: 18,
  gender: "MALE" as const,
  weightKg: 78,
  heightCm: 182,
  activityLevel: "MODERATE" as const,
};

const maintainA = computeCaloriePlan({ ...personA, nutritionGoal: "MAINTENANCE" });
assert("A BMR 1832.5", maintainA.bmr === 1832.5, String(maintainA.bmr));
assert("A TDEE ~2840", Math.abs(maintainA.tdee - 2840) <= 1, String(maintainA.tdee));
assert("A no activity bonus", maintainA.trainingBonusPct === 0 && maintainA.stepsBonusPct === 0);

const cutA = computeCaloriePlan({ ...personA, nutritionGoal: "FAT_LOSS" });
assert("A fat loss ~2414", Math.abs(cutA.calorieTarget - 2414) <= 2, String(cutA.calorieTarget));
const leanA = computeCaloriePlan({ ...personA, nutritionGoal: "LEAN_BULK" });
assert("A lean bulk ~2982", Math.abs(leanA.calorieTarget - 2982) <= 2, String(leanA.calorieTarget));
const bulkA = computeCaloriePlan({ ...personA, nutritionGoal: "MUSCLE_GAIN" });
assert("A muscle gain ~3124", Math.abs(bulkA.calorieTarget - 3124) <= 2, String(bulkA.calorieTarget));

const personB = computeCaloriePlan({
  age: 30,
  gender: "FEMALE",
  weightKg: 65,
  heightCm: 165,
  activityLevel: "LIGHT",
  nutritionGoal: "MAINTENANCE",
});
assert("B BMR 1370.25", personB.bmr === 1370.25, String(personB.bmr));
assert("B TDEE ~1884", Math.abs(personB.tdee - 1884) <= 1, String(personB.tdee));

const heavier = computeCaloriePlan({ ...personA, weightKg: 80, nutritionGoal: "MAINTENANCE" });
assert("weight change updates TDEE", heavier.tdee !== maintainA.tdee);

const macros = calculateMacros(cutA.calorieTarget, "LOSE_WEIGHT", "FAT_LOSS", 78);
const macroKcal = macros.proteinG * 4 + macros.carbsG * 4 + macros.fatG * 9;
assert("macros match calories", Math.abs(macroKcal - cutA.calorieTarget) <= 12, String(macroKcal));
assert("fiber present", macros.fiberG >= 25);

assert("fixed mode does not credit exercise", shouldCreditExerciseKcal("FIXED") === false);
assert("missing mode keeps previous credit", shouldCreditExerciseKcal(null) === true);
assert("dynamic mode credits exercise", shouldCreditExerciseKcal("DYNAMIC") === true);

const incomplete = suggestAdaptiveCalories({
  currentTarget: 2500,
  goalWeeklyKg: -0.4,
  days: [{ date: "2026-12-01", calories: 400, complete: false }],
  weights: [{ date: "2026-12-01", weightKg: 80 }],
});
assert("incomplete days block adaptation", incomplete.ready === false);

const days = Array.from({ length: 21 }, (_, i) => ({
  date: `2026-12-${String(i + 1).padStart(2, "0")}`,
  calories: 2500,
  complete: true,
}));
const weights = Array.from({ length: 21 }, (_, i) => ({
  date: `2026-12-${String(i + 1).padStart(2, "0")}`,
  weightKg: 80,
}));
const suggestion = suggestAdaptiveCalories({
  currentTarget: 2500,
  goalWeeklyKg: -0.4,
  days,
  weights,
});
assert("21 day stall can suggest a change", suggestion.ready === true && suggestion.suggestedTarget != null);

assert("kg lb round trip", Math.abs(lbToKg(kgToLb(78)) - 78) < 1e-9);

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\ncalorie engine tests passed");
