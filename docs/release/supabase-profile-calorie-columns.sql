-- NEXFORM: additive Profile-Spalten für bestehende Konten.
-- Sicher wiederholt ausführbar. Überschreibt keine Kalorien-, Makro- oder Profildaten.
-- Im Supabase SQL Editor ausführen. Nicht über die App starten.

ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "locale" TEXT NOT NULL DEFAULT 'de';
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "unitPrefs" JSONB;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "calorieMode" TEXT NOT NULL DEFAULT 'FIXED';
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "caloriePace" TEXT;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "weeklyWeightChangeKg" DOUBLE PRECISION;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "fiberTargetG" INTEGER;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "adaptiveCalories" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "manualCalorieTarget" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ProgressPhoto" ADD COLUMN IF NOT EXISTS "clientUploadId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "ProgressPhoto_userId_clientUploadId_key"
  ON "ProgressPhoto" ("userId", "clientUploadId")
  WHERE "clientUploadId" IS NOT NULL;
