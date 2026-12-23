import type { Prisma, PrismaClient, Profile } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { flattenErrorMessage } from "@/lib/database-url";
import { isSchemaMismatchError } from "@/lib/prisma-errors";

type ProfileDb = PrismaClient;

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

const columnCache = new WeakMap<ProfileDb, Set<string>>();

export function isProfileSchemaError(error: unknown): boolean {
  if (isSchemaMismatchError(error)) return true;
  const msg = flattenErrorMessage(error);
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

export function pickExistingProfileWrites(
  data: Record<string, unknown>,
  columns: Set<string> | null
): Record<string, unknown> {
  if (!columns) return omitOptionalProfileWrites(data);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "userId" || columns.has(key)) out[key] = value;
  }
  return out;
}

function optionalColumnsPresent(columns: Set<string>): boolean {
  return OPTIONAL_PROFILE_COLUMNS.every((key) => columns.has(key));
}

async function loadProfileColumns(db: ProfileDb): Promise<Set<string> | null> {
  const cached = columnCache.get(db);
  if (cached) return cached;
  try {
    const rows = await db.$queryRaw<Array<{ column_name: string }>>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'Profile'
    `;
    if (rows.length === 0) return null;
    const columns = new Set(rows.map((row) => row.column_name));
    columnCache.set(db, columns);
    return columns;
  } catch {
    return null;
  }
}

function asProfileWrite(
  data: Record<string, unknown>
): Prisma.ProfileUncheckedUpdateInput {
  return data as Prisma.ProfileUncheckedUpdateInput;
}

function asProfileCreate(
  data: Record<string, unknown>
): Prisma.ProfileUncheckedCreateInput {
  return data as Prisma.ProfileUncheckedCreateInput;
}

export async function findProfileByUserId(
  userId: string,
  db: ProfileDb = prisma
): Promise<Profile | null> {
  const columns = await loadProfileColumns(db);
  if (columns && !optionalColumnsPresent(columns)) {
    const row = await db.profile.findUnique({
      where: { userId },
      select: LEGACY_PROFILE_SELECT,
    });
    return row ? hydrateLegacyProfile(row) : null;
  }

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

async function updateExistingProfile(
  userId: string,
  data: Record<string, unknown>,
  db: ProfileDb,
  columns: Set<string> | null
): Promise<Profile> {
  const write =
    columns && !optionalColumnsPresent(columns)
      ? pickExistingProfileWrites(data, columns)
      : data;

  if (columns && !optionalColumnsPresent(columns)) {
    const saved = await db.profile.update({
      where: { userId },
      data: asProfileWrite(write),
      select: LEGACY_PROFILE_SELECT,
    });
    return hydrateLegacyProfile(saved);
  }

  try {
    return await db.profile.update({
      where: { userId },
      data: asProfileWrite(write),
    });
  } catch (error) {
    if (!isProfileSchemaError(error)) throw error;
    const saved = await db.profile.update({
      where: { userId },
      data: asProfileWrite(omitOptionalProfileWrites(data)),
      select: LEGACY_PROFILE_SELECT,
    });
    return hydrateLegacyProfile(saved);
  }
}

async function createNewProfile(
  data: Record<string, unknown>,
  db: ProfileDb,
  columns: Set<string> | null
): Promise<Profile> {
  const write =
    columns && !optionalColumnsPresent(columns)
      ? pickExistingProfileWrites(data, columns)
      : data;

  if (columns && !optionalColumnsPresent(columns)) {
    const saved = await db.profile.create({
      data: asProfileCreate(write),
      select: LEGACY_PROFILE_SELECT,
    });
    return hydrateLegacyProfile(saved);
  }

  try {
    return await db.profile.create({
      data: asProfileCreate(write),
    });
  } catch (error) {
    if (!isProfileSchemaError(error)) throw error;
    const saved = await db.profile.create({
      data: asProfileCreate(omitOptionalProfileWrites(data)),
      select: LEGACY_PROFILE_SELECT,
    });
    return hydrateLegacyProfile(saved);
  }
}

export async function upsertProfileByUserId(
  userId: string,
  create: Record<string, unknown>,
  update: Record<string, unknown>,
  db: ProfileDb = prisma
): Promise<Profile> {
  const columns = await loadProfileColumns(db);
  const existing = await findProfileByUserId(userId, db);
  if (existing) {
    return updateExistingProfile(userId, update, db, columns);
  }
  return createNewProfile({ userId, ...create }, db, columns);
}

export async function updateProfileByUserId(
  userId: string,
  data: Record<string, unknown>,
  db: ProfileDb = prisma
): Promise<Profile> {
  const columns = await loadProfileColumns(db);
  return updateExistingProfile(userId, data, db, columns);
}
