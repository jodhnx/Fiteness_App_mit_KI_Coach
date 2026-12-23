import type { PrismaClient, Profile } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isSchemaMismatchError } from "@/lib/prisma-errors";

type ProfileDb = Pick<PrismaClient, "profile">;

/** Columns added after the original Profile table. Missing in unmigrated databases. */
export const OPTIONAL_PROFILE_COLUMNS = [
  "locale",
  "unitPrefs",
  "calorieMode",
  "caloriePace",
  "weeklyWeightChangeKg",
  "fiberTargetG",
  "adaptiveCalories",
  "manualCalorieTarget",
] as const;

export type OptionalProfileColumn = (typeof OPTIONAL_PROFILE_COLUMNS)[number];

/** Existing Profile columns that older accounts already persist. */
export const LEGACY_PROFILE_SELECT = {
  id: true,
  userId: true,
  age: true,
  weightKg: true,
  heightCm: true,
  gender: true,
  activityLevel: true,
  trainingGoal: true,
  nutritionGoal: true,
  calorieTarget: true,
  proteinTargetG: true,
  carbsTargetG: true,
  fatTargetG: true,
  waterTargetMl: true,
  bio: true,
  experienceLevel: true,
  workoutDaysPerWeek: true,
  bmi: true,
  theme: true,
  uiDensity: true,
  dailyStepGoal: true,
  activeMinuteGoal: true,
  moveCalorieGoal: true,
  targetWeightKg: true,
  targetWeightDate: true,
  trainingLocation: true,
  bodyFatPct: true,
  muscleMassKg: true,
  neckCm: true,
  chestCm: true,
  waistCm: true,
  hipsCm: true,
  colorMode: true,
  countryCode: true,
  createdAt: true,
  updatedAt: true,
} as const;

type LegacyProfileRow = {
  [K in keyof typeof LEGACY_PROFILE_SELECT]: Profile[K];
};

export function isProfileSchemaError(error: unknown): boolean {
  if (isSchemaMismatchError(error)) return true;
  const msg = error instanceof Error ? error.message : String(error);
  return (
    /P2022/i.test(msg) ||
    /column .* does not exist/i.test(msg) ||
    /does not exist in the current database/i.test(msg)
  );
}

/**
 * Fill optional fields when the live table does not have the new columns.
 * calorieMode DYNAMIC keeps the previous remaining-calorie credit.
 */
export function hydrateLegacyProfile(row: LegacyProfileRow): Profile {
  return {
    ...row,
    locale: "de",
    unitPrefs: null,
    calorieMode: "DYNAMIC",
    caloriePace: null,
    weeklyWeightChangeKg: null,
    fiberTargetG: null,
    adaptiveCalories: true,
    manualCalorieTarget: false,
  };
}

export function omitOptionalProfileWrites(
  data: Record<string, unknown>
): Record<string, unknown> {
  const out = { ...data };
  for (const key of OPTIONAL_PROFILE_COLUMNS) {
    delete out[key];
  }
  return out;
}

export async function findProfileByUserId(
  userId: string,
  db: ProfileDb = prisma
): Promise<Profile | null> {
  try {
    return await db.profile.findUnique({ where: { userId } });
  } catch (error) {
    if (!isProfileSchemaError(error)) throw error;
    const row = await db.profile.findUnique({
      where: { userId },
      select: LEGACY_PROFILE_SELECT,
    });
    return row ? hydrateLegacyProfile(row) : null;
  }
}

export async function upsertProfileByUserId(
  userId: string,
  create: Record<string, unknown>,
  update: Record<string, unknown>,
  db: ProfileDb = prisma
): Promise<Profile> {
  try {
    return await db.profile.upsert({
      where: { userId },
      create: create as Parameters<PrismaClient["profile"]["upsert"]>[0]["create"],
      update: update as Parameters<PrismaClient["profile"]["upsert"]>[0]["update"],
    });
  } catch (error) {
    if (!isProfileSchemaError(error)) throw error;
    const saved = await db.profile.upsert({
      where: { userId },
      create: omitOptionalProfileWrites(create) as Parameters<
        PrismaClient["profile"]["upsert"]
      >[0]["create"],
      update: omitOptionalProfileWrites(update) as Parameters<
        PrismaClient["profile"]["upsert"]
      >[0]["update"],
      select: LEGACY_PROFILE_SELECT,
    });
    return hydrateLegacyProfile(saved);
  }
}

export async function updateProfileByUserId(
  userId: string,
  data: Record<string, unknown>,
  db: ProfileDb = prisma
): Promise<Profile> {
  try {
    return await db.profile.update({
      where: { userId },
      data: data as Parameters<PrismaClient["profile"]["update"]>[0]["data"],
    });
  } catch (error) {
    if (!isProfileSchemaError(error)) throw error;
    const saved = await db.profile.update({
      where: { userId },
      data: omitOptionalProfileWrites(data) as Parameters<
        PrismaClient["profile"]["update"]
      >[0]["data"],
      select: LEGACY_PROFILE_SELECT,
    });
    return hydrateLegacyProfile(saved);
  }
}
