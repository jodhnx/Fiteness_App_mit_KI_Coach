export type CalorieMode = "FIXED" | "DYNAMIC";

export function normalizeCalorieMode(value: unknown): CalorieMode {
  return value === "DYNAMIC" ? "DYNAMIC" : "FIXED";
}

/** Missing mode keeps previous remaining credit so existing accounts are not switched silently. */
export function shouldCreditExerciseKcal(mode: unknown): boolean {
  if (mode == null || mode === "") return true;
  return normalizeCalorieMode(mode) === "DYNAMIC";
}

export function creditedExerciseKcal(mode: unknown, burned: number): number {
  return shouldCreditExerciseKcal(mode) ? burned : 0;
}
