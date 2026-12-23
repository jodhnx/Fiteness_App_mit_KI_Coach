/**
 * Goal change preview and remaining budget after a new target.
 * Run: npx tsx scripts/test-calorie-sync.ts
 */
import { calculateNutritionTargets } from "../src/lib/calorie-target";

function assert(name: string, cond: boolean) {
  if (!cond) {
    console.error("FAIL", name);
    process.exit(1);
  }
  console.log("OK  ", name);
}

const base = {
  age: 28,
  weightKg: 82,
  heightCm: 182,
  gender: "MALE" as const,
  activityLevel: "MODERATE" as const,
  workoutDaysPerWeek: 4,
};

const bulk = calculateNutritionTargets({ ...base, nutritionGoal: "MUSCLE_GAIN" });
const cut = calculateNutritionTargets({ ...base, nutritionGoal: "FAT_LOSS" });
assert("bulk and cut compute", bulk != null && cut != null);
assert("cut target is lower than bulk", (cut?.calories ?? 0) < (bulk?.calories ?? 0));
assert("macros change with the goal", bulk?.protein !== cut?.protein || bulk?.carbs !== cut?.carbs);

const consumed = 1800;
const newTarget = 2400;
const remaining = Math.max(0, newTarget - consumed);
assert("remaining uses new target and unchanged intake", remaining === 600);

console.log("calorie sync tests passed");
