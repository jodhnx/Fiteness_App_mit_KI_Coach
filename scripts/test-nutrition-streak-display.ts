import { resolveNutritionStreakDisplay } from "../src/lib/nutrition-streak-display";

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

console.log("Nutrition streak display\n");

assert(
  "same day keeps count",
  resolveNutritionStreakDisplay(
    { currentDays: 4, lastTrackedAt: "2026-12-28T00:00:00.000Z" },
    "2026-12-28"
  )?.currentDays === 4
);
assert(
  "yesterday stays visible and pending",
  resolveNutritionStreakDisplay(
    { currentDays: 4, lastTrackedAt: "2026-12-27T00:00:00.000Z" },
    "2026-12-28"
  )?.pendingToday === true
);
assert(
  "cache without lastTrackedAt stays hidden",
  resolveNutritionStreakDisplay({ currentDays: 4 }, "2026-12-28")?.currentDays === 0
);
assert(
  "missed full day hides stale cached streak",
  resolveNutritionStreakDisplay(
    { currentDays: 4, lastTrackedAt: "2026-12-26T00:00:00.000Z" },
    "2026-12-28"
  )?.currentDays === 0
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
