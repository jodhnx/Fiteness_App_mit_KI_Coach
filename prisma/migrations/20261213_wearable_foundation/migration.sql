-- Additive wearable foundation. Does not delete rows or existing columns.
-- Apply later with: npx prisma migrate deploy
-- Do not run against production until explicitly approved.

CREATE TYPE "WearableConnectionStatus" AS ENUM (
  'NOT_CONFIGURED',
  'PENDING',
  'CONNECTED',
  'SYNCING',
  'ERROR',
  'DISCONNECTED'
);

CREATE TYPE "WearableSyncStatus" AS ENUM (
  'STARTED',
  'SUCCESS',
  'PARTIAL',
  'FAILED'
);

CREATE TYPE "WearableMetricType" AS ENUM (
  'STEPS',
  'ACTIVE_ENERGY',
  'RESTING_ENERGY',
  'HEART_RATE',
  'RESTING_HEART_RATE',
  'HRV_SDNN',
  'HRV_RMSSD',
  'SLEEP_DURATION',
  'DISTANCE',
  'EXERCISE_DURATION',
  'BLOOD_OXYGEN',
  'RESPIRATORY_RATE',
  'BODY_WEIGHT',
  'BODY_FAT_PERCENTAGE',
  'FLOORS_CLIMBED',
  'VO2_MAX'
);

CREATE TYPE "WearableAggregationType" AS ENUM (
  'SAMPLE',
  'INTERVAL',
  'HOURLY',
  'DAILY',
  'AVERAGE',
  'SUM'
);

ALTER TYPE "WearableProvider" ADD VALUE IF NOT EXISTS 'HEALTH_AUTO_EXPORT';
ALTER TYPE "WearableProvider" ADD VALUE IF NOT EXISTS 'ZEPP';
ALTER TYPE "WearableProvider" ADD VALUE IF NOT EXISTS 'STRAVA';
ALTER TYPE "WearableProvider" ADD VALUE IF NOT EXISTS 'OTHER';

ALTER TABLE "WearableConnection"
  ADD COLUMN "displayName" TEXT,
  ADD COLUMN "status" "WearableConnectionStatus" NOT NULL DEFAULT 'NOT_CONFIGURED',
  ADD COLUMN "externalAccountId" TEXT,
  ADD COLUMN "lastSyncAttemptAt" TIMESTAMP(3),
  ADD COLUMN "lastErrorCode" TEXT,
  ADD COLUMN "disconnectedAt" TIMESTAMP(3),
  ADD COLUMN "healthConsentAt" TIMESTAMP(3),
  ADD COLUMN "coachConsentAt" TIMESTAMP(3);

-- Past successful syncs stay connected. A row without lastSyncAt is never upgraded.
UPDATE "WearableConnection"
SET "status" = 'CONNECTED'
WHERE "isActive" = true
  AND "lastSyncAt" IS NOT NULL
  AND "disconnectedAt" IS NULL;

UPDATE "WearableConnection"
SET "status" = 'DISCONNECTED'
WHERE "isActive" = false
  AND "disconnectedAt" IS NOT NULL;

CREATE UNIQUE INDEX "WearableConnection_id_userId_key"
  ON "WearableConnection"("id", "userId");

CREATE INDEX "WearableConnection_userId_status_idx"
  ON "WearableConnection"("userId", "status");

CREATE TABLE "WearableMeasurement" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "connectionId" TEXT NOT NULL,
  "metricType" "WearableMetricType" NOT NULL,
  "value" DOUBLE PRECISION NOT NULL,
  "unit" TEXT NOT NULL,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3),
  "source" TEXT,
  "deviceName" TEXT,
  "externalSampleId" TEXT,
  "deduplicationKey" TEXT NOT NULL,
  "sourceTimezone" TEXT,
  "aggregationType" "WearableAggregationType" NOT NULL,
  "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WearableMeasurement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WearableMeasurement_connectionId_deduplicationKey_key"
  ON "WearableMeasurement"("connectionId", "deduplicationKey");
CREATE INDEX "WearableMeasurement_userId_metricType_startAt_idx"
  ON "WearableMeasurement"("userId", "metricType", "startAt");
CREATE INDEX "WearableMeasurement_userId_startAt_idx"
  ON "WearableMeasurement"("userId", "startAt");
CREATE INDEX "WearableMeasurement_connectionId_startAt_idx"
  ON "WearableMeasurement"("connectionId", "startAt");

ALTER TABLE "WearableMeasurement"
  ADD CONSTRAINT "WearableMeasurement_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WearableMeasurement"
  ADD CONSTRAINT "WearableMeasurement_connection_user_fkey"
  FOREIGN KEY ("connectionId", "userId") REFERENCES "WearableConnection"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "WearableSleepSession" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "connectionId" TEXT NOT NULL,
  "externalId" TEXT,
  "deduplicationKey" TEXT NOT NULL,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "durationSec" INTEGER NOT NULL,
  "awakeSec" INTEGER,
  "lightSec" INTEGER,
  "deepSec" INTEGER,
  "remSec" INTEGER,
  "unspecifiedSec" INTEGER,
  "source" TEXT,
  "deviceName" TEXT,
  "sourceTimezone" TEXT,
  "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "WearableSleepSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WearableSleepSession_connectionId_deduplicationKey_key"
  ON "WearableSleepSession"("connectionId", "deduplicationKey");
CREATE INDEX "WearableSleepSession_userId_startAt_idx"
  ON "WearableSleepSession"("userId", "startAt");
CREATE INDEX "WearableSleepSession_connectionId_startAt_idx"
  ON "WearableSleepSession"("connectionId", "startAt");

ALTER TABLE "WearableSleepSession"
  ADD CONSTRAINT "WearableSleepSession_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WearableSleepSession"
  ADD CONSTRAINT "WearableSleepSession_connection_user_fkey"
  FOREIGN KEY ("connectionId", "userId") REFERENCES "WearableConnection"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "WearableSyncLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "connectionId" TEXT NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL,
  "finishedAt" TIMESTAMP(3),
  "status" "WearableSyncStatus" NOT NULL,
  "receivedCount" INTEGER NOT NULL DEFAULT 0,
  "createdCount" INTEGER NOT NULL DEFAULT 0,
  "updatedCount" INTEGER NOT NULL DEFAULT 0,
  "duplicateCount" INTEGER NOT NULL DEFAULT 0,
  "invalidCount" INTEGER NOT NULL DEFAULT 0,
  "errorCode" TEXT,
  "errorMessage" TEXT,
  CONSTRAINT "WearableSyncLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WearableSyncLog_connectionId_startedAt_idx"
  ON "WearableSyncLog"("connectionId", "startedAt");
CREATE INDEX "WearableSyncLog_userId_startedAt_idx"
  ON "WearableSyncLog"("userId", "startedAt");

ALTER TABLE "WearableSyncLog"
  ADD CONSTRAINT "WearableSyncLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WearableSyncLog"
  ADD CONSTRAINT "WearableSyncLog_connection_user_fkey"
  FOREIGN KEY ("connectionId", "userId") REFERENCES "WearableConnection"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
