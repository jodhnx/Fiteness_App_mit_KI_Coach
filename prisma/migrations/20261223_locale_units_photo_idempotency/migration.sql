-- Additive preferences and upload idempotency. Do not apply to production without approval.
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "locale" TEXT NOT NULL DEFAULT 'de';
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "unitPrefs" JSONB;
ALTER TABLE "ProgressPhoto" ADD COLUMN IF NOT EXISTS "clientUploadId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "ProgressPhoto_userId_clientUploadId_key"
  ON "ProgressPhoto" ("userId", "clientUploadId")
  WHERE "clientUploadId" IS NOT NULL;
