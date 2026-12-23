-- Additive calorie engine preferences. Do not apply to production without approval.
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "calorieMode" TEXT NOT NULL DEFAULT 'FIXED';
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "caloriePace" TEXT;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "weeklyWeightChangeKg" DOUBLE PRECISION;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "fiberTargetG" INTEGER;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "adaptiveCalories" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "manualCalorieTarget" BOOLEAN NOT NULL DEFAULT false;
-- Existing accounts keep the previous remaining-calorie credit until they choose a mode.
UPDATE "Profile" SET "calorieMode" = 'DYNAMIC' WHERE "calorieMode" = 'FIXED';
