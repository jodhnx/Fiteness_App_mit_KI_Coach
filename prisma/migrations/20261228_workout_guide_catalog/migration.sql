-- Additive catalog fields. Existing exercise rows and foreign keys stay intact.

ALTER TABLE "ExerciseLibrary" ADD COLUMN IF NOT EXISTS "nameEn" TEXT;
ALTER TABLE "ExerciseLibrary" ADD COLUMN IF NOT EXISTS "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "ExerciseLibrary" ADD COLUMN IF NOT EXISTS "externalId" TEXT;
ALTER TABLE "ExerciseLibrary" ADD COLUMN IF NOT EXISTS "catalogSource" TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE "ExerciseLibrary" ADD COLUMN IF NOT EXISTS "isArchived" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS "ExerciseLibrary_externalId_key" ON "ExerciseLibrary"("externalId");
CREATE INDEX IF NOT EXISTS "ExerciseLibrary_isArchived_idx" ON "ExerciseLibrary"("isArchived");
CREATE INDEX IF NOT EXISTS "ExerciseLibrary_catalogSource_idx" ON "ExerciseLibrary"("catalogSource");
