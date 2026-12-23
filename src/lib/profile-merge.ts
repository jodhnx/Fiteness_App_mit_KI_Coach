import type { Profile } from "@prisma/client";
import { trainingGoalFromNutritionGoal } from "@/lib/nutrition";
import { profileToMetricsInput } from "@/lib/profile-calculations";
import { computeProfileTargets, type CaloriePlanContext } from "@/lib/calorie-target";
import {
  applySmartGoalsToProfilePatch,
  shouldRecalculateCalories,
} from "@/lib/smart-goals";
import { sanitizeCalorieTarget } from "@/lib/daily-kcal";

type ProfileWithManual = Profile & { manualCalorieTarget?: boolean | null };

const NUTRITION_GOALS = new Set([
  "FAT_LOSS",
  "MAINTENANCE",
  "LEAN_BULK",
  "MUSCLE_GAIN",
  "RECOMP",
]);

function isNutritionGoal(value: string): value is NonNullable<Profile["nutritionGoal"]> {
  return NUTRITION_GOALS.has(value);
}

function patchedNutritionGoal(value: unknown): Profile["nutritionGoal"] {
  if (typeof value === "string" && isNutritionGoal(value)) return value;
  return null;
}

/**
 * Merge a profile patch. Existing stored calories stay unless the user
 * changes a calculation input or explicitly requests a recalculation.
 */
export function mergeProfile(
  existing: Profile | null,
  patch: Record<string, unknown>,
  calorieContext?: CaloriePlanContext
): Record<string, unknown> {
  const withSmart = applySmartGoalsToProfilePatch(existing, patch);
  const nextNutritionGoal = patchedNutritionGoal(patch.nutritionGoal);
  const mergedSmart = {
    ...(existing ?? {}),
    ...withSmart,
    ...(nextNutritionGoal
      ? { trainingGoal: trainingGoalFromNutritionGoal(nextNutritionGoal) }
      : {}),
  } as Profile;
  const input = profileToMetricsInput(mergedSmart);
  if (!input) return mergedSmart;

  const computed = computeProfileTargets(mergedSmart, calorieContext);
  if (!computed) return mergedSmart;

  const existingManual = Boolean((existing as ProfileWithManual | null)?.manualCalorieTarget);
  const explicitManual = patch.manualCalorieTarget === true;
  const explicitRecalc = patch.manualCalorieTarget === false;
  const keepManual =
    (explicitManual || existingManual) &&
    !explicitRecalc &&
    (patch.calorieTarget != null || existing?.calorieTarget != null);

  const storedCalories = sanitizeCalorieTarget(existing?.calorieTarget);
  const recalcNeeded =
    storedCalories == null ||
    shouldRecalculateCalories(patch) ||
    explicitRecalc;

  if (keepManual) {
    return {
      ...mergedSmart,
      trainingGoal:
        mergedSmart.trainingGoal ?? trainingGoalFromNutritionGoal(input.nutritionGoal),
      nutritionGoal: input.nutritionGoal,
      calorieTarget:
        sanitizeCalorieTarget(patch.calorieTarget ?? existing?.calorieTarget) ??
        computed.calorieTarget,
      manualCalorieTarget: true,
      proteinTargetG:
        patch.proteinTargetG != null ? patch.proteinTargetG : existing?.proteinTargetG ?? computed.proteinTargetG,
      carbsTargetG:
        patch.carbsTargetG != null ? patch.carbsTargetG : existing?.carbsTargetG ?? computed.carbsTargetG,
      fatTargetG:
        patch.fatTargetG != null ? patch.fatTargetG : existing?.fatTargetG ?? computed.fatTargetG,
      bmi: computed.bmi,
    };
  }

  if (!recalcNeeded && existing) {
    return {
      ...mergedSmart,
      trainingGoal:
        mergedSmart.trainingGoal ?? trainingGoalFromNutritionGoal(input.nutritionGoal),
      nutritionGoal: input.nutritionGoal,
      calorieTarget: existing.calorieTarget,
      proteinTargetG: existing.proteinTargetG,
      carbsTargetG: existing.carbsTargetG,
      fatTargetG: existing.fatTargetG,
      fiberTargetG: existing.fiberTargetG ?? computed.fiberTargetG,
      bmi: existing.bmi ?? computed.bmi,
      manualCalorieTarget: existingManual,
    };
  }

  return {
    ...mergedSmart,
    trainingGoal:
      mergedSmart.trainingGoal ?? trainingGoalFromNutritionGoal(input.nutritionGoal),
    nutritionGoal: input.nutritionGoal,
    calorieTarget: computed.calorieTarget,
    manualCalorieTarget: false,
    proteinTargetG: computed.proteinTargetG,
    carbsTargetG: computed.carbsTargetG,
    fatTargetG: computed.fatTargetG,
    fiberTargetG: computed.fiberTargetG,
    bmi: computed.bmi,
  };
}
