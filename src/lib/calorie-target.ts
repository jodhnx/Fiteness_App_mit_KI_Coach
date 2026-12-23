import { differenceInDays, isAfter } from "date-fns";
import type { ActivityLevel, Gender, NutritionGoal, Profile, TrainingGoal } from "@prisma/client";
import { calculateBMR, calculateMacros, trainingGoalFromNutritionGoal } from "@/lib/nutrition";
import {
  areStoredMacrosPlausible,
  sanitizeWeightKgForTargets,
  sanitizeAgeForTargets,
  sanitizeHeightCmForTargets,
} from "@/lib/nutrition-macros";
import { recommendedTrainingDays } from "@/lib/profile-training-days";
import type { CalculatedTargets, ProfileMetricsInput } from "@/lib/profile-types";
import { sanitizeCalorieTarget } from "@/lib/daily-kcal";

function calculateBMI(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

/** Mifflin-St Jeor activity factors (TDEE = BMR × factor) */
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

/** Start estimates for healthy adults. Not a medical guarantee. */
const GOAL_ADJUSTMENT: Record<
  NutritionGoal,
  { defaultPct: number; minPct: number; maxPct: number }
> = {
  FAT_LOSS: { defaultPct: -0.15, minPct: -0.2, maxPct: -0.1 },
  MAINTENANCE: { defaultPct: 0, minPct: 0, maxPct: 0 },
  LEAN_BULK: { defaultPct: 0.05, minPct: 0.05, maxPct: 0.08 },
  MUSCLE_GAIN: { defaultPct: 0.1, minPct: 0.08, maxPct: 0.12 },
  RECOMP: { defaultPct: 0, minPct: -0.05, maxPct: 0.05 },
};

export type CaloriePace = "slow" | "moderate" | "fast";
export type CalorieMode = "FIXED" | "DYNAMIC";

const KCAL_PER_KG = 7700;
const MIN_CALORIES_FLOOR = 1200;
const MAX_CALORIES_CEILING = 5500;

export type CaloriePlanContext = {
  /** Ø Schritte/Tag (7-Tage oder heute) */
  averageDailySteps?: number | null;
  /** Ø aktive Minuten/Tag (Cardio + Sport) */
  averageActiveMinutes?: number | null;
};

export type CaloriePlanInput = {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
  trainingGoal?: TrainingGoal;
  workoutDaysPerWeek?: number | null;
  targetWeightKg?: number | null;
  targetWeightDate?: Date | null;
  weeklyWeightChangeKg?: number | null;
  caloriePace?: CaloriePace | null;
  context?: CaloriePlanContext;
};

export type CaloriePlanBreakdown = {
  bmr: number;
  activityFactor: number;
  tdee: number;
  trainingBonusPct: number;
  stepsBonusPct: number;
  cardioBonusPct: number;
  adjustedTdee: number;
  goalPct: number;
  goalCalories: number;
  dateAdjustedCalories: number | null;
  calorieTarget: number;
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Activity factor already covers usual movement. Extra bonuses stay 0. */
export function trainingFrequencyBonusPct(_workoutDaysPerWeek?: number | null): number {
  return 0;
}

export function stepsBonusPct(_averageDailySteps?: number | null): number {
  return 0;
}

export function cardioBonusPct(_averageActiveMinutes?: number | null): number {
  return 0;
}

function goalPercentForInput(
  nutritionGoal: NutritionGoal,
  _trainingGoal: TrainingGoal,
  pace?: CaloriePace | null
): number {
  const band = GOAL_ADJUSTMENT[nutritionGoal];
  if (nutritionGoal === "FAT_LOSS") {
    if (pace === "slow") return -0.1;
    if (pace === "fast") return -0.2;
    return -0.15;
  }
  return band.defaultPct;
}

function roundKcal(value: number): number {
  return Math.round(value);
}

function roundBmr(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Kalorienbedarf laut Zielgewicht bis Datum (auf Basis TDEE) */
export function caloriesForWeightDeadline(
  tdee: number,
  weightKg: number,
  targetWeightKg: number,
  targetDate: Date
): number | null {
  const days = Math.max(14, differenceInDays(targetDate, new Date()));
  if (days <= 0 || Math.abs(targetWeightKg - weightKg) < 0.2) return null;

  const kgChange = targetWeightKg - weightKg;
  const dailyDelta = (kgChange * KCAL_PER_KG) / days;
  return Math.round(tdee + dailyDelta);
}

function mergeGoalAndDateTargets(
  goalCalories: number,
  tdee: number,
  dateCalories: number | null,
  nutritionGoal: NutritionGoal,
  kgChange: number
): number {
  if (dateCalories == null) return goalCalories;

  const losing = kgChange < -0.2;
  const gaining = kgChange > 0.2;

  if (nutritionGoal === "FAT_LOSS" || losing) {
    return Math.round(Math.min(goalCalories, dateCalories));
  }
  if (nutritionGoal === "MUSCLE_GAIN" || nutritionGoal === "LEAN_BULK" || gaining) {
    return Math.round(Math.max(goalCalories, dateCalories));
  }
  return Math.round((goalCalories + dateCalories) / 2);
}

/**
 * Zentrale Kalorienberechnung — einzige Quelle für Zielkalorien in der App.
 * Validates inputs; returns conservative maintenance-like plan only when data is valid.
 */
export function computeCaloriePlan(input: CaloriePlanInput): CaloriePlanBreakdown {
  const age = sanitizeAgeForTargets(input.age) ?? input.age;
  const weightKg = sanitizeWeightKgForTargets(input.weightKg) ?? input.weightKg;
  const heightCm = sanitizeHeightCmForTargets(input.heightCm) ?? input.heightCm;

  const trainingGoal =
    input.trainingGoal ?? trainingGoalFromNutritionGoal(input.nutritionGoal);

  const bmrExact = calculateBMR(weightKg, heightCm, age, input.gender);
  const bmr = roundBmr(bmrExact);
  const activityFactor = ACTIVITY_MULTIPLIERS[input.activityLevel];
  const tdeeExact = bmrExact * activityFactor;
  const tdee = roundKcal(tdeeExact);

  const trainingBonusPct = 0;
  const stepsPct = 0;
  const cardioPct = 0;
  const adjustedTdee = tdee;
  const goalPct = goalPercentForInput(
    input.nutritionGoal,
    trainingGoal,
    input.caloriePace
  );
  const goalCalories = roundKcal(tdeeExact * (1 + goalPct));

  let dateCalories: number | null = null;
  const targetKg = input.targetWeightKg;
  const targetDate = input.targetWeightDate;
  const weekly = input.weeklyWeightChangeKg;
  if (weekly != null && Number.isFinite(weekly) && Math.abs(weekly) >= 0.05) {
    const dailyDelta = (weekly * KCAL_PER_KG) / 7;
    dateCalories = roundKcal(tdeeExact + dailyDelta);
  } else if (targetKg != null && targetDate && isAfter(targetDate, new Date())) {
    dateCalories = caloriesForWeightDeadline(
      tdeeExact,
      weightKg,
      targetKg,
      targetDate
    );
  }

  const kgChange =
    weekly != null && Number.isFinite(weekly)
      ? weekly
      : targetKg != null
        ? targetKg - weightKg
        : 0;
  let rawTarget = mergeGoalAndDateTargets(
    goalCalories,
    tdeeExact,
    dateCalories,
    input.nutritionGoal,
    kgChange
  );

  const bmi = weightKg / ((heightCm / 100) * (heightCm / 100));
  const blockDeficit = age < 18 || bmi < 18.5;
  if (blockDeficit && rawTarget < tdee) {
    rawTarget = tdee;
  }

  const minCal = Math.max(MIN_CALORIES_FLOOR, roundKcal(bmrExact * 1.1));
  const maxCal = Math.min(
    MAX_CALORIES_CEILING,
    Math.max(minCal + 200, roundKcal(tdeeExact * 1.35))
  );
  const calorieTarget = clamp(rawTarget, minCal, maxCal);

  return {
    bmr,
    activityFactor,
    tdee,
    trainingBonusPct,
    stepsBonusPct: stepsPct,
    cardioBonusPct: cardioPct,
    adjustedTdee,
    goalPct,
    goalCalories,
    dateAdjustedCalories: dateCalories,
    calorieTarget,
  };
}

export function profileToCaloriePlanInput(
  profile: Profile,
  context?: CaloriePlanContext
): CaloriePlanInput | null {
  if (
    !profile.age ||
    !profile.weightKg ||
    !profile.heightCm ||
    !profile.gender ||
    !profile.activityLevel
  ) {
    return null;
  }

  const nutritionGoal = profile.nutritionGoal ?? "MAINTENANCE";
  return {
    age: profile.age,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    gender: profile.gender,
    activityLevel: profile.activityLevel,
    nutritionGoal,
    trainingGoal:
      profile.trainingGoal ?? trainingGoalFromNutritionGoal(nutritionGoal),
    workoutDaysPerWeek: profile.workoutDaysPerWeek,
    targetWeightKg: profile.targetWeightKg,
    targetWeightDate: profile.targetWeightDate,
    weeklyWeightChangeKg:
      "weeklyWeightChangeKg" in profile
        ? ((profile as Profile & { weeklyWeightChangeKg?: number | null }).weeklyWeightChangeKg ?? null)
        : null,
    caloriePace:
      "caloriePace" in profile
        ? ((profile as Profile & { caloriePace?: CaloriePace | null }).caloriePace ?? null)
        : null,
    context,
  };
}

export function computeCaloriePlanFromProfile(
  profile: Profile,
  context?: CaloriePlanContext
): CaloriePlanBreakdown | null {
  const input = profileToCaloriePlanInput(profile, context);
  if (!input) return null;
  return computeCaloriePlan(input);
}

/** Makros + BMI — für Profil-API und Einstellungen */
export function computeProfileTargets(
  profile: Profile,
  context?: CaloriePlanContext
): CalculatedTargets | null {
  const plan = computeCaloriePlanFromProfile(profile, context);
  if (!plan) return null;

  const nutritionGoal = profile.nutritionGoal ?? "MAINTENANCE";
  const trainingGoal =
    profile.trainingGoal ?? trainingGoalFromNutritionGoal(nutritionGoal);
  const macros = calculateMacros(
    plan.calorieTarget,
    trainingGoal,
    nutritionGoal,
    profile.weightKg
  );

  return {
    bmi: calculateBMI(profile.weightKg!, profile.heightCm!),
    bmr: plan.bmr,
    calorieTarget: plan.calorieTarget,
    proteinTargetG: macros.proteinG,
    carbsTargetG: macros.carbsG,
    fatTargetG: macros.fatG,
    fiberTargetG: macros.fiberG,
    tdee: plan.tdee,
    recommendedTrainingDays: recommendedTrainingDays(
      profile.workoutDaysPerWeek,
      trainingGoal
    ),
  };
}

export type NutritionTargets = {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterTargetMl: number;
  nutritionGoal: Profile["nutritionGoal"];
  profileComplete: boolean;
};

export function nutritionTargetsFromProfile(
  profile: Profile | null,
  context?: CaloriePlanContext
): NutritionTargets {
  const profileComplete = Boolean(
    profile?.weightKg &&
      profile.heightCm &&
      profile.age &&
      profile.gender &&
      profile.activityLevel
  );

  if (!profile || !profileComplete) {
    return {
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      waterTargetMl: profile?.waterTargetMl ?? 2500,
      nutritionGoal: profile?.nutritionGoal ?? null,
      profileComplete: false,
    };
  }

  if (profile.calorieTarget != null && profile.proteinTargetG != null) {
    const calories = sanitizeCalorieTarget(profile.calorieTarget);
    if (calories == null) {
      console.warn(
        "[calorie-target] ignoring implausible profile.calorieTarget",
        Math.round(Number(profile.calorieTarget) || 0)
      );
    }
    if (calories != null) {
      const proteinG = profile.proteinTargetG;
      const carbsG = profile.carbsTargetG ?? 0;
      const fatG = profile.fatTargetG ?? 0;
      const plausible = areStoredMacrosPlausible({
        calories,
        proteinG,
        carbsG,
        fatG,
        weightKg: profile.weightKg,
      });
      if (plausible) {
        return {
          calories,
          proteinG,
          carbsG,
          fatG,
          waterTargetMl: profile.waterTargetMl ?? 2500,
          nutritionGoal: profile.nutritionGoal ?? null,
          profileComplete: true,
        };
      }
      console.warn(
        "[calorie-target] stored macros implausible — recomputing",
        { calories, proteinG, carbsG, fatG }
      );
    }
  }

  const computed = computeProfileTargets(profile, context);
  if (!computed) {
    return {
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      waterTargetMl: profile.waterTargetMl ?? 2500,
      nutritionGoal: profile.nutritionGoal ?? null,
      profileComplete: false,
    };
  }

  return {
    calories: computed.calorieTarget,
    proteinG: computed.proteinTargetG,
    carbsG: computed.carbsTargetG,
    fatG: computed.fatTargetG,
    waterTargetMl: profile.waterTargetMl ?? 2500,
    nutritionGoal: profile.nutritionGoal ?? null,
    profileComplete: true,
  };
}

/** @deprecated use computeCaloriePlanFromProfile — Alias für Smart-Goals */
export function resolveCalorieTarget(
  profile: Profile,
  context?: CaloriePlanContext
): number | null {
  return computeCaloriePlanFromProfile(profile, context)?.calorieTarget ?? null;
}

function metricsToPlanInput(
  metrics: ProfileMetricsInput,
  targetWeightKg?: number | null,
  targetWeightDate?: Date | null,
  context?: CaloriePlanContext
): CaloriePlanInput {
  return {
    age: metrics.age,
    weightKg: metrics.weightKg,
    heightCm: metrics.heightCm,
    gender: metrics.gender,
    activityLevel: metrics.activityLevel,
    nutritionGoal: metrics.nutritionGoal,
    trainingGoal: metrics.trainingGoal,
    workoutDaysPerWeek: metrics.workoutDaysPerWeek,
    targetWeightKg: targetWeightKg ?? null,
    targetWeightDate: targetWeightDate ?? null,
    context,
  };
}

/** Client-side Vorschau (Einstellungen) */
export function previewTargetsFromForm(fields: {
  age?: string | number;
  weightKg?: string | number;
  heightCm?: string | number;
  gender?: Gender | string;
  activityLevel?: ActivityLevel;
  trainingGoal?: TrainingGoal;
  nutritionGoal?: NutritionGoal;
  workoutDaysPerWeek?: string | number;
  targetWeightKg?: string | number;
  targetWeightDate?: string;
}): CalculatedTargets | null {
  const age = Number(fields.age);
  const weightKg = Number(fields.weightKg);
  const heightCm = Number(fields.heightCm);
  if (
    !Number.isFinite(age) ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    !fields.gender ||
    !fields.activityLevel ||
    !fields.nutritionGoal
  ) {
    return null;
  }

  const nutritionGoal = fields.nutritionGoal as NutritionGoal;
  const trainingGoal =
    (fields.trainingGoal as TrainingGoal) ?? trainingGoalFromNutritionGoal(nutritionGoal);
  const workoutDays = fields.workoutDaysPerWeek
    ? Number(fields.workoutDaysPerWeek)
    : undefined;

  const targetKg = fields.targetWeightKg ? Number(fields.targetWeightKg) : null;
  const targetDateStr = fields.targetWeightDate?.trim();
  const targetDate =
    targetKg != null && Number.isFinite(targetKg) && targetDateStr
      ? new Date(targetDateStr)
      : null;

  const plan = computeCaloriePlan(
    metricsToPlanInput(
      {
        age,
        weightKg,
        heightCm,
        gender: fields.gender as Gender,
        activityLevel: fields.activityLevel as ActivityLevel,
        trainingGoal,
        nutritionGoal,
        workoutDaysPerWeek: Number.isFinite(workoutDays) ? workoutDays : undefined,
      },
      targetKg,
      targetDate && !Number.isNaN(targetDate.getTime()) ? targetDate : null
    )
  );

  const macros = calculateMacros(
    plan.calorieTarget,
    trainingGoal,
    nutritionGoal,
    weightKg
  );
  return {
    bmi: calculateBMI(weightKg, heightCm),
    bmr: plan.bmr,
    calorieTarget: plan.calorieTarget,
    proteinTargetG: macros.proteinG,
    carbsTargetG: macros.carbsG,
    fatTargetG: macros.fatG,
    fiberTargetG: macros.fiberG,
    tdee: plan.tdee,
    recommendedTrainingDays: recommendedTrainingDays(
      Number.isFinite(workoutDays) ? workoutDays : undefined,
      trainingGoal
    ),
  };
}

/**
 * Public SSOT for daily nutrition targets.
 * Prefer this over ad-hoc macro math elsewhere.
 */
export function calculateNutritionTargets(input: {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  nutritionGoal: NutritionGoal;
  trainingGoal?: TrainingGoal;
  workoutDaysPerWeek?: number | null;
  targetWeightKg?: number | null;
  targetWeightDate?: Date | null;
  context?: CaloriePlanContext;
}): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  bmr: number;
  tdee: number;
} | null {
  const age = sanitizeAgeForTargets(input.age);
  const weightKg = sanitizeWeightKgForTargets(input.weightKg);
  const heightCm = sanitizeHeightCmForTargets(input.heightCm);
  if (age == null || weightKg == null || heightCm == null) return null;

  const trainingGoal =
    input.trainingGoal ?? trainingGoalFromNutritionGoal(input.nutritionGoal);
  const plan = computeCaloriePlan({
    ...input,
    age,
    weightKg,
    heightCm,
    trainingGoal,
  });
  const macros = calculateMacros(
    plan.calorieTarget,
    trainingGoal,
    input.nutritionGoal,
    weightKg
  );
  return {
    calories: macros.calories,
    protein: macros.proteinG,
    carbs: macros.carbsG,
    fat: macros.fatG,
    bmr: plan.bmr,
    tdee: plan.tdee,
  };
}

/** Beispielrechnungen für Doku / Tests */
export function exampleCaloriePlans(): {
  label: string;
  plan: CaloriePlanBreakdown;
}[] {
  const base = {
    age: 28,
    heightCm: 182,
    gender: "MALE" as Gender,
    activityLevel: "VERY_ACTIVE" as ActivityLevel,
    workoutDaysPerWeek: 5,
  };

  return [
    {
      label: "Bulk — 82 kg, Muskelaufbau, sehr aktiv, 5× Training",
      plan: computeCaloriePlan({
        ...base,
        weightKg: 82,
        nutritionGoal: "MUSCLE_GAIN",
        trainingGoal: "GAIN_MUSCLE",
      }),
    },
    {
      label: "Maintenance — 78 kg",
      plan: computeCaloriePlan({
        ...base,
        weightKg: 78,
        activityLevel: "MODERATE",
        workoutDaysPerWeek: 3,
        nutritionGoal: "MAINTENANCE",
      }),
    },
    {
      label: "Cut — 85 kg, Fettabbau, moderat aktiv",
      plan: computeCaloriePlan({
        age: 30,
        weightKg: 85,
        heightCm: 180,
        gender: "MALE",
        activityLevel: "MODERATE",
        workoutDaysPerWeek: 4,
        nutritionGoal: "FAT_LOSS",
        trainingGoal: "LOSE_WEIGHT",
      }),
    },
  ];
}
