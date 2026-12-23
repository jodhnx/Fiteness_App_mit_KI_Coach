/**
 * Existing-user calorie targets: stored values, goal switch, schema fallback, API errors.
 * Run: npx --no-install tsx scripts/test-existing-user-calories.ts
 */
import { Prisma } from "@prisma/client";
import { calculateNutritionTargets } from "../src/lib/calorie-target";
import { readStoredProfileTargets } from "../src/lib/profile-targets-sync";
import { mergeProfile } from "../src/lib/profile-merge";
import { formatApiErrorMessage } from "../src/lib/format-api-error";
import {
  hydrateLegacyProfile,
  omitOptionalProfileWrites,
  pickExistingProfileWrites,
} from "../src/lib/profile-db";
import type { Profile } from "@prisma/client";

let failed = 0;
function assert(name: string, cond: boolean, detail?: unknown) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
    return;
  }
  console.log("OK  ", name);
}

const storedProfile = {
  id: "profile-existing",
  userId: "user-existing",
  age: 32,
  weightKg: 78,
  heightCm: 176,
  gender: "MALE",
  activityLevel: "MODERATE",
  trainingGoal: "MAINTAIN",
  nutritionGoal: "MAINTENANCE",
  calorieTarget: 2480,
  proteinTargetG: 140,
  carbsTargetG: 280,
  fatTargetG: 78,
  waterTargetMl: 2500,
  bio: null,
  experienceLevel: "INTERMEDIATE",
  workoutDaysPerWeek: 4,
  bmi: 25.2,
  theme: "turquoise",
  uiDensity: "standard",
  dailyStepGoal: 10000,
  activeMinuteGoal: 30,
  moveCalorieGoal: 500,
  targetWeightKg: null,
  targetWeightDate: null,
  trainingLocation: "GYM",
  bodyFatPct: null,
  muscleMassKg: null,
  neckCm: null,
  chestCm: null,
  waistCm: null,
  hipsCm: null,
  colorMode: "light",
  countryCode: "AT",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
} as const;

const hydrated = hydrateLegacyProfile(storedProfile);
assert("legacy profile keeps stored calories", hydrated.calorieTarget === 2480);
assert("legacy profile keeps stored protein", hydrated.proteinTargetG === 140);
assert("legacy profile does not invent a new calorie target", hydrated.calorieTarget === storedProfile.calorieTarget);

const stored = readStoredProfileTargets(hydrated);
assert("stored targets load for existing user", stored?.calorieTarget === 2480);
assert("stored macros stay", stored?.proteinTargetG === 140 && stored.carbsTargetG === 280 && stored.fatTargetG === 78);

const untouched = mergeProfile(hydrated, { bio: "bestehend" });
assert("unrelated patch keeps stored calories", untouched.calorieTarget === 2480);
assert("unrelated patch keeps stored protein", untouched.proteinTargetG === 140);

const lean = mergeProfile(hydrated, {
  nutritionGoal: "LEAN_BULK",
  manualCalorieTarget: false,
});
const leanPreview = calculateNutritionTargets({
  age: 32,
  weightKg: 78,
  heightCm: 176,
  gender: "MALE",
  activityLevel: "MODERATE",
  nutritionGoal: "LEAN_BULK",
  workoutDaysPerWeek: 4,
});
assert("lean bulk preview exists", Boolean(leanPreview));
assert("maintenance to lean bulk raises calories", Number(lean.calorieTarget) > 2480);
assert(
  "lean bulk uses central calculation",
  lean.calorieTarget === leanPreview?.calories &&
    lean.proteinTargetG === leanPreview?.protein &&
    lean.carbsTargetG === leanPreview?.carbs &&
    lean.fatTargetG === leanPreview?.fat
);

const afterLean = {
  ...hydrated,
  nutritionGoal: "LEAN_BULK",
  calorieTarget: Number(lean.calorieTarget),
  proteinTargetG: Number(lean.proteinTargetG),
  carbsTargetG: Number(lean.carbsTargetG),
  fatTargetG: Number(lean.fatTargetG),
} as Profile;

const cut = mergeProfile(afterLean, {
  nutritionGoal: "FAT_LOSS",
  manualCalorieTarget: false,
});
assert("lean bulk to diet lowers calories", Number(cut.calorieTarget) < Number(lean.calorieTarget));
assert("diet keeps macros", Number(cut.proteinTargetG) > 0 && Number(cut.carbsTargetG) > 0 && Number(cut.fatTargetG) > 0);

const manualKept = mergeProfile(
  { ...hydrated, manualCalorieTarget: true } as Profile,
  { nutritionGoal: "LEAN_BULK" }
);
assert("manual target stays without explicit confirmation", manualKept.calorieTarget === 2480);

const stripped = omitOptionalProfileWrites({
  calorieTarget: 2600,
  calorieMode: "FIXED",
  fiberTargetG: 30,
  locale: "de",
});
assert("legacy write keeps calorieTarget", stripped.calorieTarget === 2600);
assert("legacy write drops missing optional columns", stripped.calorieMode === undefined && stripped.fiberTargetG === undefined);

const legacyColumns = new Set(["userId", "calorieTarget", "proteinTargetG", "nutritionGoal"]);
const picked = pickExistingProfileWrites(
  {
    userId: "user-existing",
    calorieTarget: 2807,
    proteinTargetG: 152,
    nutritionGoal: "LEAN_BULK",
    calorieMode: "FIXED",
    fiberTargetG: 39,
    manualCalorieTarget: false,
  },
  legacyColumns
);
assert("legacy column write keeps calorie target", picked.calorieTarget === 2807);
assert("legacy column write skips missing calorieMode", picked.calorieMode === undefined);
assert("legacy column write skips missing fiber", picked.fiberTargetG === undefined);

const consumed = 1800;
const remainingAfterLean = Math.max(0, Number(lean.calorieTarget) - consumed);
assert("remaining budget uses new target and unchanged intake", remainingAfterLean === Number(lean.calorieTarget) - consumed);

const schemaError = new Prisma.PrismaClientKnownRequestError("column calorieMode does not exist", {
  code: "P2022",
  clientVersion: "7.8.0",
});
const schemaMessage = formatApiErrorMessage(schemaError);
assert("schema error is not mapped to nutrition plans", !/Ernährungspläne/i.test(schemaMessage));
assert("schema error stays generic", /nicht verfügbar|erneut versuchen/i.test(schemaMessage));

if (failed) {
  console.error(`\n${failed} existing-user calorie tests failed`);
  process.exit(1);
}
console.log("\nexisting-user calorie tests passed");
