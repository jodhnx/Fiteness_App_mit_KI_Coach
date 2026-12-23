-- Additive set kind. Existing sets stay working sets.
ALTER TABLE "WorkoutSet" ADD COLUMN "setKind" TEXT NOT NULL DEFAULT 'WORKING';
