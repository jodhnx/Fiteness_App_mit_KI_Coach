/**
 * Energy sources stay single-counted. Coach health text stays internal.
 * Run: npx --no-install tsx scripts/test-energy-and-coach-health.ts
 */
import { computeCaloriePlan } from "../src/lib/calorie-target";
import { combineExerciseEnergySources } from "../src/lib/energy-sources";
import { generateLocalCoachReply } from "../src/lib/coach-engine";
import {
  formatCoachHealthSummary,
  messagesWithoutHealthSummary,
} from "../src/lib/wearables/coach-health";

let failed = 0;
function assert(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name);
    return;
  }
  console.log("OK  ", name);
}

const base = {
  age: 30,
  weightKg: 80,
  heightCm: 180,
  gender: "MALE" as const,
  activityLevel: "MODERATE" as const,
  nutritionGoal: "MAINTENANCE" as const,
  workoutDaysPerWeek: 3,
};
const planA = computeCaloriePlan(base);
const planB = computeCaloriePlan(base);
assert("calorie target is stable", planA.calorieTarget === planB.calorieTarget && planA.calorieTarget > 0);

const once = combineExerciseEnergySources({
  stepKcal: 80,
  enduranceKcal: 200,
  workoutKcal: 0,
  healthMetricKcal: 280,
  wearableActiveKcal: 500,
});
assert("metric that already includes steps and activity is not added again", once.calories === 280 && once.residualHealth === 0);
const separate = combineExerciseEnergySources({
  stepKcal: 80,
  enduranceKcal: 200,
  workoutKcal: 150,
  healthMetricKcal: 80,
  wearableActiveKcal: 400,
});
assert("logged training stays even when the metric is only steps", separate.calories === 430);
assert("wearable active kcal is not a fourth source", separate.calories === 80 + 200 + 150);

const hidden = formatCoachHealthSummary({
  coachAllowed: false,
  lines: [
    {
      label: "Schritte",
      value: 9000,
      unit: "Schritte",
      period: "letzte 36 Stunden",
      fresh: true,
      source: "importierte Messung",
    },
  ],
});
assert("revoked coach consent produces no text", hidden.internalText === "" && hidden.externalPayload == null);

const stale = formatCoachHealthSummary({
  coachAllowed: true,
  lines: [
    {
      label: "Schlaf",
      value: 7.5,
      unit: "h",
      period: "Aufwachtag 2026-06-01",
      fresh: false,
      source: "importierte Messung",
    },
  ],
});
assert("stale health is labeled", stale.internalText.includes("veraltet") && stale.externalPayload == null);
const external = messagesWithoutHealthSummary(
  [{ role: "system", content: `Kontext\n${stale.internalText}` }],
  stale.internalText
);
assert("external messages drop the health block", !external[0]?.content.includes("7.5"));

const local = generateLocalCoachReply({
  message: "Wie soll ich trainieren?",
  contextText: "Kalorienziel: 2500 kcal",
  healthSummary: stale.internalText,
});
assert("local coach can see the consented summary", local.message.includes("veraltet"));
assert("local coach states that this is not a diagnosis", local.message.includes("keine Diagnose"));

if (failed) process.exit(1);
console.log("\nenergy and coach health tests passed");
