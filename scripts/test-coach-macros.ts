/**
 * Deterministic meal macro math for the coach tool.
 * Run: npx tsx scripts/test-coach-macros.ts
 */
import { calculateMealMacros } from "../src/lib/ai/coach-tools";

let passed = 0;
let failed = 0;

function assert(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}`);
  }
}

const meal = calculateMealMacros([
  {
    name: "Topfen",
    grams: 150,
    caloriesPer100g: 100,
    proteinPer100g: 12,
    carbsPer100g: 4,
    fatPer100g: 2,
  },
  {
    name: "Erdäpfel",
    grams: 200,
    caloriesPer100g: 70,
    proteinPer100g: 2,
    carbsPer100g: 15,
    fatPer100g: 0.1,
  },
]);

assert("150 g Topfen = 150 kcal", meal.items[0]?.calories === 150);
assert("150 g Topfen = 18 g protein", meal.items[0]?.proteinG === 18);
assert("200 g Erdäpfel = 140 kcal", meal.items[1]?.calories === 140);
assert("200 g Erdäpfel = 30 g carbs", meal.items[1]?.carbsG === 30);
assert("total kcal 290", meal.totals.calories === 290);
assert("total protein 22", meal.totals.proteinG === 22);
assert("total fat 3.2", meal.totals.fatG === 3.2);

let rejected = false;
try {
  calculateMealMacros([
    {
      name: "x",
      grams: -1,
      caloriesPer100g: 1,
      proteinPer100g: 1,
      carbsPer100g: 1,
      fatPer100g: 1,
    },
  ]);
} catch {
  rejected = true;
}
assert("negative grams rejected", rejected);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
