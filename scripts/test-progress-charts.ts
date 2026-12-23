/**
 * Progress chart aggregation from stored daily values.
 * Run: npx tsx scripts/test-progress-charts.ts
 */
import {
  aggregateNutrition,
  aggregateSumByRange,
} from "../src/lib/progress-chart-utils";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const nutrition = [
  { date: "2026-12-21", label: "Mo", calories: 2100, proteinG: 172 },
  { date: "2026-12-22", label: "Di", calories: 2300, proteinG: 185 },
  { date: "2026-12-23", label: "Mi", calories: 2000, proteinG: 163 },
];

const weekProtein = aggregateNutrition(nutrition, "week", "proteinG");
assert(weekProtein[0]?.value === 172, "Monday protein");
assert(weekProtein[1]?.value === 185, "Tuesday protein");
assert(weekProtein[2]?.value === 163, "Wednesday protein");

const weekCalories = aggregateNutrition(nutrition, "week", "calories");
assert(weekCalories.every((point) => point.value >= 2000), "calories stay kcal values");

const volume = aggregateSumByRange(
  [{ date: "2026-12-23", label: "Mi", value: 2400 }],
  "week"
);
assert(volume[0]?.value === 2400, "3x10x80 = 2400");

const frequency = aggregateSumByRange(
  [
    { date: "2026-12-23", label: "Mi", value: 1 },
    { date: "2026-12-23", label: "Mi", value: 1 },
  ],
  "week"
);
assert(frequency[0]?.value === 2, "two completed sessions on one day");

console.log("progress chart tests passed");
