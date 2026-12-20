-- Additive consent fields. Existing connections stay without a grant.

ALTER TABLE "WearableConnection"
  ADD COLUMN "healthConsentVersion" TEXT,
  ADD COLUMN "grantedCategories" TEXT,
  ADD COLUMN "healthRevokedAt" TIMESTAMP(3),
  ADD COLUMN "coachRevokedAt" TIMESTAMP(3);
