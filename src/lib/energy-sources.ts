/**
 * Exercise calories that may be credited once.
 * Wearable active energy is not a fourth addend: it can already sit inside
 * the health-metric total or a logged activity.
 */
export function combineExerciseEnergySources(input: {
  stepKcal: number;
  enduranceKcal: number;
  workoutKcal: number;
  healthMetricKcal: number;
  wearableActiveKcal?: number | null;
}): { calories: number; residualHealth: number } {
  const loggedPlusSteps = input.stepKcal + input.enduranceKcal + input.workoutKcal;
  const residualHealth = Math.max(0, input.healthMetricKcal - loggedPlusSteps);
  return {
    calories: loggedPlusSteps + residualHealth,
    residualHealth,
  };
}
