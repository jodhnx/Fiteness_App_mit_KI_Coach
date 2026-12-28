/**
 * Imports a validated Health Auto Export body for the connection that owns the token.
 * Revoked or missing consent writes no measurements.
 */

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildDeduplicationKey } from "@/lib/wearables/deduplication";
import {
  assertWearableConsent,
  categoryForMetric,
  ConsentDeniedError,
} from "@/lib/wearables/consent";
import { consentStateFromRow } from "@/lib/wearables/consent-store";
import { parseHealthAutoExportEnvelope } from "@/lib/wearables/providers/health-auto-export";
import { adaptHealthAutoExport, type HaeGranularity } from "@/lib/wearables/providers/hae-adapter";
import { parseHaeWorkouts } from "@/lib/wearables/hae-workouts";
import { computeAvgSpeedKmh } from "@/lib/cardio-pace";
import { verifyWearableCredential } from "@/lib/wearables/credential-store";
import type { ProviderMeasurement, ProviderSleep } from "@/lib/wearables/providers/provider-interface";

export const IMPORT_MAX_BYTES = 1_000_000;
export const IMPORT_RATE_LIMIT = 30;

export type ImportResult = {
  status: "SUCCESS" | "FAILED";
  created: number;
  updated: number;
  /** Already stored with the same value. */
  duplicate?: number;
  invalid: number;
  errorCode?: string;
};

function granularityFromHeader(raw: string | null): HaeGranularity | null {
  const value = raw?.trim().toLowerCase();
  if (!value) return null;
  if (value === "day" || value === "days" || value === "daily") return { summarized: true, grouping: "day" };
  if (value === "hour" || value === "hours" || value === "hourly") return { summarized: true, grouping: "hour" };
  if (value === "minute" || value === "minutes") return { summarized: false, grouping: "minute" };
  if (value === "second" || value === "seconds") return { summarized: false, grouping: "second" };
  return null;
}

function isWholePayloadInvalid(body: unknown) {
  return !parseHealthAutoExportEnvelope(body).ok;
}

async function withinRateLimit(connectionId: string, limit: number) {
  const since = new Date(Date.now() - 60_000);
  const count = await prisma.wearableSyncLog.count({
    where: { connectionId, startedAt: { gte: since } },
  });
  return count < limit;
}

function measurementKey(connectionId: string, row: ProviderMeasurement) {
  return buildDeduplicationKey({
    connectionId,
    metricType: row.metricType,
    aggregationType: row.aggregationType,
    startAt: new Date(row.startAt),
    endAt: row.endAt ? new Date(row.endAt) : null,
    source: row.source,
    deviceName: row.deviceName,
    // "stat:mean" repeats for every point. Without the time all pulse values would share one row.
    externalSampleId: row.externalSampleId?.startsWith("stat:")
      ? [row.externalSampleId, row.startAt, row.source ?? ""].join("|")
      : row.externalSampleId,
  });
}

export async function importHealthAutoExport(input: {
  rawToken: string;
  body: unknown;
  aggregationHeader: string | null;
  byteLength: number;
  rateLimit?: number;
}): Promise<ImportResult> {
  if (input.byteLength > IMPORT_MAX_BYTES) {
    return { status: "FAILED", created: 0, updated: 0, invalid: 1, errorCode: "PAYLOAD_TOO_LARGE" };
  }
  let identity: { userId: string; connectionId: string };
  try {
    identity = await verifyWearableCredential(input.rawToken);
  } catch {
    return { status: "FAILED", created: 0, updated: 0, invalid: 0, errorCode: "UNAUTHORIZED" };
  }

  const limit = input.rateLimit ?? IMPORT_RATE_LIMIT;
  if (!(await withinRateLimit(identity.connectionId, limit))) {
    return { status: "FAILED", created: 0, updated: 0, invalid: 0, errorCode: "RATE_LIMIT" };
  }

  const granularity = granularityFromHeader(input.aggregationHeader);
  const startedAt = new Date();
  if (!granularity) {
    await writeLog(identity, startedAt, "FAILED", 0, 0, 0, 1, "TIME", "Zeitgruppierung fehlt");
    return { status: "FAILED", created: 0, updated: 0, invalid: 1, errorCode: "TIME" };
  }

  const adapted = adaptHealthAutoExport(input.body, granularity);
  if (adapted.failures[0]?.code === "INVALID_PAYLOAD" && isWholePayloadInvalid(input.body)) {
    await writeLog(identity, startedAt, "FAILED", 0, 0, 0, 1, "PAYLOAD", adapted.failures[0].message);
    return { status: "FAILED", created: 0, updated: 0, invalid: 1, errorCode: "PAYLOAD" };
  }
  const parsedWorkouts = parseHaeWorkouts(input.body);
  let created = 0;
  let updated = 0;
  let duplicate = 0;
  let denied = 0;
  let invalid = adapted.failures.length + parsedWorkouts.invalid;

  try {
    await prisma.$transaction(async (tx) => {
      const connection = await tx.wearableConnection.findFirst({
        where: { id: identity.connectionId, userId: identity.userId },
      });
      if (!connection) throw new ConsentDeniedError("Verbindung nicht gefunden");
      const state = consentStateFromRow(connection);
      const allowed: ProviderMeasurement[] = [];
      for (const row of adapted.measurements) {
        try {
          assertWearableConsent(state, "import", categoryForMetric(row.metricType));
          allowed.push(row);
        } catch (error) {
          if (!(error instanceof ConsentDeniedError)) throw error;
          invalid += 1;
          denied += 1;
          if (state.healthRevokedAt || !state.healthConsentAt) {
            throw error;
          }
        }
      }
      const allowedSleep: ProviderSleep[] = [];
      for (const row of adapted.sleep) {
        try {
          assertWearableConsent(state, "import", "sleep");
          allowedSleep.push(row);
        } catch (error) {
          if (!(error instanceof ConsentDeniedError)) throw error;
          invalid += 1;
          denied += 1;
          if (state.healthRevokedAt || !state.healthConsentAt) throw error;
        }
      }

      // Last value wins when one export contains the same window twice.
      const byKey = new Map<string, ProviderMeasurement>();
      for (const row of allowed) byKey.set(measurementKey(identity.connectionId, row), row);
      const keys = [...byKey.keys()];
      const stored = new Map<string, { id: string; value: number }>();
      for (let i = 0; i < keys.length; i += 1000) {
        const rows = await tx.wearableMeasurement.findMany({
          where: {
            connectionId: identity.connectionId,
            deduplicationKey: { in: keys.slice(i, i + 1000) },
          },
          select: { id: true, value: true, deduplicationKey: true },
        });
        for (const row of rows) stored.set(row.deduplicationKey, { id: row.id, value: Number(row.value) });
      }
      const missing: Prisma.WearableMeasurementCreateManyInput[] = [];
      for (const [deduplicationKey, row] of byKey) {
        const existing = stored.get(deduplicationKey);
        if (!existing) {
          missing.push({
            userId: identity.userId,
            connectionId: identity.connectionId,
            metricType: row.metricType,
            value: row.value,
            unit: row.unit,
            startAt: new Date(row.startAt),
            endAt: row.endAt ? new Date(row.endAt) : null,
            source: row.source,
            deviceName: row.deviceName,
            externalSampleId: row.externalSampleId,
            deduplicationKey,
            sourceTimezone: row.sourceTimezone,
            aggregationType: row.aggregationType,
          });
        } else if (existing.value !== row.value) {
          await tx.wearableMeasurement.update({
            where: { id: existing.id },
            data: { value: row.value, unit: row.unit, importedAt: new Date() },
          });
          updated += 1;
        } else {
          duplicate += 1;
        }
      }
      for (let i = 0; i < missing.length; i += 1000) {
        const batch = missing.slice(i, i + 1000);
        const result = await tx.wearableMeasurement.createMany({ data: batch, skipDuplicates: true });
        created += result.count;
        duplicate += batch.length - result.count;
      }

      for (const row of allowedSleep) {
        const deduplicationKey = [
          "sleep",
          identity.connectionId,
          row.startAt,
          row.endAt,
          row.source ?? "",
        ].join("|");
        const existing = await tx.wearableSleepSession.findUnique({
          where: {
            connectionId_deduplicationKey: {
              connectionId: identity.connectionId,
              deduplicationKey,
            },
          },
          select: { id: true },
        });
        if (existing) {
          await tx.wearableSleepSession.update({
            where: { id: existing.id },
            data: {
              durationSec: row.durationSec,
              awakeSec: row.awakeSec,
              lightSec: row.lightSec,
              deepSec: row.deepSec,
              remSec: row.remSec,
              unspecifiedSec: row.unspecifiedSec,
              importedAt: new Date(),
            },
          });
          updated += 1;
        } else {
          await tx.wearableSleepSession.create({
            data: {
              userId: identity.userId,
              connectionId: identity.connectionId,
              deduplicationKey,
              startAt: new Date(row.startAt),
              endAt: new Date(row.endAt),
              durationSec: row.durationSec,
              awakeSec: row.awakeSec,
              lightSec: row.lightSec,
              deepSec: row.deepSec,
              remSec: row.remSec,
              unspecifiedSec: row.unspecifiedSec,
              source: row.source,
              deviceName: row.deviceName,
              sourceTimezone: row.sourceTimezone,
            },
          });
          created += 1;
        }
      }

      let workoutsAllowed = false;
      try {
        assertWearableConsent(state, "import", "workouts");
        workoutsAllowed = true;
      } catch (error) {
        if (!(error instanceof ConsentDeniedError)) throw error;
        invalid += parsedWorkouts.workouts.length;
        denied += parsedWorkouts.workouts.length;
        if (state.healthRevokedAt || !state.healthConsentAt) throw error;
      }
      if (workoutsAllowed) {
        for (const workout of parsedWorkouts.workouts) {
          const existing = await tx.enduranceActivity.findFirst({
            where: {
              connectionId: identity.connectionId,
              externalId: workout.externalId,
              userId: identity.userId,
            },
            select: { id: true },
          });
          const data = {
            type: workout.type,
            startedAt: new Date(workout.startedAt),
            durationSec: workout.durationSec,
            distanceM: workout.distanceM,
            caloriesBurned: workout.caloriesBurned,
            avgSpeedKmh: computeAvgSpeedKmh(workout.distanceM ?? undefined, workout.durationSec),
            avgHeartRate: workout.avgHeartRate,
            maxHeartRate: workout.maxHeartRate,
            sourceProvider: "HEALTH_AUTO_EXPORT" as const,
            externalId: workout.externalId,
            connectionId: identity.connectionId,
            notes: workout.source ? `${workout.name} · ${workout.source}` : workout.name,
          };
          if (existing) {
            await tx.enduranceActivity.update({ where: { id: existing.id }, data });
            updated += 1;
          } else {
            await tx.enduranceActivity.create({
              data: { userId: identity.userId, ...data },
            });
            created += 1;
          }
        }
      }

      const succeeded = created + updated + duplicate > 0;
      const emptyCode = denied > 0 ? "CONSENT" : "EMPTY";
      await tx.wearableSyncLog.create({
        data: {
          userId: identity.userId,
          connectionId: identity.connectionId,
          startedAt,
          finishedAt: new Date(),
          status: succeeded ? "SUCCESS" : "FAILED",
          receivedCount: adapted.measurements.length + adapted.sleep.length + parsedWorkouts.workouts.length + parsedWorkouts.invalid,
          createdCount: created,
          updatedCount: updated,
          duplicateCount: duplicate,
          invalidCount: invalid,
          errorCode: succeeded ? null : emptyCode,
          errorMessage: succeeded
            ? null
            : denied > 0
              ? "Keine freigegebenen Messwerte gespeichert"
              : "Der Export enthielt keine unterstützten Messwerte",
        },
      });
      await tx.wearableConnection.update({
        where: { id: identity.connectionId },
        data: {
          lastSyncAttemptAt: new Date(),
          ...(succeeded
            ? { status: "CONNECTED", lastSyncAt: new Date(), lastErrorCode: null, isActive: true }
            : { lastErrorCode: emptyCode }),
        },
      });
    }, { timeout: 45_000, maxWait: 10_000 });
  } catch (error) {
    if (error instanceof ConsentDeniedError) {
      await writeLog(identity, startedAt, "FAILED", 0, 0, 0, invalid + 1, "CONSENT", error.message);
      return { status: "FAILED", created: 0, updated: 0, invalid: invalid + 1, errorCode: "CONSENT" };
    }
    await writeLog(identity, startedAt, "FAILED", 0, 0, 0, invalid, "IMPORT", "Import abgebrochen");
    return { status: "FAILED", created: 0, updated: 0, invalid, errorCode: "IMPORT" };
  }

  const stored = created + updated + duplicate > 0;
  if (stored) {
    try {
      const { rollupWearableDay } = await import("@/lib/wearables/rollup-daily");
      await rollupWearableDay(identity.userId);
    } catch {
      /* Dashboard liest die Messwerte beim nächsten Abruf erneut. */
    }
  }
  return {
    status: stored ? "SUCCESS" : "FAILED",
    created,
    updated,
    duplicate,
    invalid,
    errorCode: stored ? undefined : denied > 0 ? "CONSENT" : "EMPTY",
  };
}

async function writeLog(
  identity: { userId: string; connectionId: string },
  startedAt: Date,
  status: "SUCCESS" | "FAILED",
  created: number,
  updated: number,
  duplicate: number,
  invalid: number,
  errorCode: string | null,
  errorMessage: string | null
) {
  await prisma.wearableSyncLog.create({
    data: {
      userId: identity.userId,
      connectionId: identity.connectionId,
      startedAt,
      finishedAt: new Date(),
      status,
      receivedCount: created + updated + invalid,
      createdCount: created,
      updatedCount: updated,
      duplicateCount: duplicate,
      invalidCount: invalid,
      errorCode,
      errorMessage,
    },
  });
  await prisma.wearableConnection.update({
    where: { id: identity.connectionId },
    data: { lastSyncAttemptAt: new Date(), lastErrorCode: errorCode },
  });
}
