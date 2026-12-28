import { prisma } from "@/lib/prisma";
import { WEARABLE_METRICS, type WearableMetric } from "@/lib/wearables/constants";
import {
  assertWearableConsent,
  categoryForMetric,
  ConsentDeniedError,
} from "@/lib/wearables/consent";
import { consentStateFromRow } from "@/lib/wearables/consent-store";
import type { NormalizedMeasurement } from "@/lib/wearables/validation";

const measurementSelect = {
  metricType: true,
  value: true,
  unit: true,
  startAt: true,
  aggregationType: true,
  source: true,
  deduplicationKey: true,
  externalSampleId: true,
} as const;

async function displayFilters(userId: string, metricType?: WearableMetric) {
  const connections = await prisma.wearableConnection.findMany({
    where: {
      userId,
      status: { not: "DISCONNECTED" },
      OR: [{ isActive: true }, { status: "CONNECTED" }],
    },
    select: {
      id: true,
      status: true,
      healthConsentAt: true,
      healthRevokedAt: true,
      coachConsentAt: true,
      coachRevokedAt: true,
      grantedCategories: true,
    },
  });
  const filters: { connectionId: string; metricType: { in: WearableMetric[] } }[] = [];
  for (const connection of connections) {
    const state = consentStateFromRow(connection);
    const metrics = WEARABLE_METRICS.filter((metric) => {
      if (metricType && metric !== metricType) return false;
      try {
        assertWearableConsent(state, "display", categoryForMetric(metric));
        return true;
      } catch (error) {
        if (error instanceof ConsentDeniedError) return false;
        throw error;
      }
    });
    if (metrics.length > 0) {
      filters.push({ connectionId: connection.id, metricType: { in: metrics } });
    }
  }
  return filters;
}

/**
 * All reads and writes filter by the authenticated user.
 * The composite FK also rejects a connection that belongs to someone else.
 * Not called from product routes in Phase 1.
 */

export async function listMeasurementsForUser(input: {
  userId: string;
  metricType?: NormalizedMeasurement["metricType"];
  from: Date;
  to: Date;
  limit?: number;
}) {
  const filters = await displayFilters(input.userId, input.metricType);
  if (filters.length === 0) return [];
  return prisma.wearableMeasurement.findMany({
    where: {
      userId: input.userId,
      startAt: { gte: input.from, lte: input.to },
      OR: filters,
    },
    orderBy: [{ startAt: "asc" }, { id: "asc" }],
    take: Math.min(input.limit ?? 100, 500),
    select: measurementSelect,
  });
}

/** Sessions that start before the window and reach into it stay included. */
type SleepStoredRow = {
  id: string;
  startAt: Date;
  endAt: Date;
  durationSec: number;
  awakeSec: number | null;
  lightSec: number | null;
  deepSec: number | null;
  remSec: number | null;
  unspecifiedSec: number | null;
  source: string | null;
  sourceTimezone: string | null;
};

const sleepSelect = {
  id: true,
  startAt: true,
  endAt: true,
  durationSec: true,
  awakeSec: true,
  lightSec: true,
  deepSec: true,
  remSec: true,
  unspecifiedSec: true,
  source: true,
  sourceTimezone: true,
} as const;

export async function listSleepSessionsForUser(input: {
  userId: string;
  from: Date;
  to: Date;
  limit?: number;
}) {
  const filters = await displayFilters(input.userId, "SLEEP_DURATION");
  if (filters.length === 0) return [];
  return prisma.wearableSleepSession.findMany({
    where: {
      userId: input.userId,
      startAt: { lt: input.to },
      endAt: { gt: input.from },
      OR: filters.map((filter) => ({ connectionId: filter.connectionId })),
    },
    orderBy: [{ startAt: "asc" }, { id: "asc" }],
    take: Math.min(input.limit ?? 100, 500),
    select: sleepSelect,
  });
}

/** Pages the whole sleep window. Charts must not stop after 500 intervals. */
export async function collectSleepSessionsForUser(input: {
  userId: string;
  from: Date;
  to: Date;
}) {
  const filters = await displayFilters(input.userId, "SLEEP_DURATION");
  if (filters.length === 0) {
    return {
      rows: [] as SleepStoredRow[],
      truncated: false,
      hidden: await explainHiddenDisplay(input.userId, "SLEEP_DURATION"),
    };
  }
  const pageSize = 500;
  const rows: SleepStoredRow[] = [];
  let cursor: { startAt: Date; id: string } | null = null;
  let truncated = false;
  for (let page = 0; page < 40; page += 1) {
    const batch: SleepStoredRow[] = await prisma.wearableSleepSession.findMany({
      where: {
        userId: input.userId,
        AND: [
          { OR: filters.map((filter) => ({ connectionId: filter.connectionId })) },
          { startAt: { lt: input.to } },
          { endAt: { gt: input.from } },
          cursor
            ? {
                OR: [
                  { startAt: { gt: cursor.startAt } },
                  { startAt: cursor.startAt, id: { gt: cursor.id } },
                ],
              }
            : {},
        ],
      },
      orderBy: [{ startAt: "asc" }, { id: "asc" }],
      take: pageSize,
      select: sleepSelect,
    });
    rows.push(...batch);
    const last = batch.at(-1);
    if (!last || batch.length < pageSize) {
      truncated = false;
      break;
    }
    cursor = { startAt: last.startAt, id: last.id };
    if (page === 39) truncated = true;
  }
  return { rows, truncated, hidden: null as string | null };
}

export async function earliestMeasurementAt(input: {
  userId: string;
  metricType: WearableMetric;
}): Promise<Date | null> {
  const filters = await displayFilters(input.userId, input.metricType);
  if (filters.length === 0) return null;
  const row = await prisma.wearableMeasurement.findFirst({
    where: { userId: input.userId, OR: filters },
    orderBy: [{ startAt: "asc" }, { id: "asc" }],
    select: { startAt: true },
  });
  return row?.startAt ?? null;
}

/** Pages the whole window. A safety cap still keeps the newest stored row. */
export async function collectSeriesRows(input: {
  userId: string;
  metricType: WearableMetric;
  from: Date;
  to: Date;
}) {
  const filters = await displayFilters(input.userId, input.metricType);
  if (filters.length === 0) {
    return { rows: [], truncated: false, hidden: await explainHiddenDisplay(input.userId, input.metricType) };
  }
  const pageSize = 500;
  type SeriesStoredRow = {
    id: string;
    value: number;
    aggregationType: "SAMPLE" | "INTERVAL" | "HOURLY" | "DAILY" | "AVERAGE" | "SUM";
    connectionId: string;
    source: string | null;
    startAt: Date;
    endAt: Date | null;
    externalSampleId: string | null;
  };
  const rows: SeriesStoredRow[] = [];
  let cursor: { startAt: Date; id: string } | null = null;
  let truncated = false;
  for (let page = 0; page < 40; page += 1) {
    const batch: SeriesStoredRow[] = await prisma.wearableMeasurement.findMany({
      where: {
        userId: input.userId,
        AND: [
          { OR: filters },
          { startAt: { lte: input.to } },
          cursor
            ? {
                OR: [
                  { startAt: { gt: cursor.startAt } },
                  { startAt: cursor.startAt, id: { gt: cursor.id } },
                ],
              }
            : { startAt: { gte: input.from } },
        ],
      },
      orderBy: [{ startAt: "asc" }, { id: "asc" }],
      take: pageSize,
      select: {
        id: true,
        value: true,
        aggregationType: true,
        connectionId: true,
        source: true,
        startAt: true,
        endAt: true,
        externalSampleId: true,
      },
    });
    rows.push(...batch);
    const last = batch.at(-1);
    if (!last || batch.length < pageSize) {
      truncated = false;
      break;
    }
    cursor = { startAt: last.startAt, id: last.id };
    if (page === 39) truncated = true;
  }
  if (truncated) {
    const newest = await prisma.wearableMeasurement.findFirst({
      where: {
        userId: input.userId,
        AND: [{ OR: filters }, { startAt: { gte: input.from, lte: input.to } }],
      },
      orderBy: [{ startAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        value: true,
        aggregationType: true,
        connectionId: true,
        source: true,
        startAt: true,
        endAt: true,
        externalSampleId: true,
      },
    });
    if (newest && !rows.some((row) => row.id === newest.id)) rows.push(newest);
  }
  return { rows, truncated, hidden: null as string | null };
}

export async function listDayReadingsForUser(input: {
  userId: string;
  metricType: WearableMetric;
  from: Date;
  to: Date;
  limit?: number;
}) {
  const limit = Math.min(input.limit ?? 500, 500);
  const filters = await displayFilters(input.userId, input.metricType);
  if (filters.length === 0) {
    return { rows: [], truncated: false, hidden: await explainHiddenDisplay(input.userId, input.metricType) };
  }
  const rows = await prisma.wearableMeasurement.findMany({
    where: {
      userId: input.userId,
      startAt: { gte: input.from, lte: input.to },
      OR: filters,
    },
    orderBy: [{ startAt: "asc" }, { id: "asc" }],
    take: limit,
    select: {
      value: true,
      aggregationType: true,
      connectionId: true,
      source: true,
      startAt: true,
      endAt: true,
    },
  });
  return { rows, truncated: rows.length === limit, hidden: null as string | null };
}

async function explainHiddenDisplay(userId: string, metric: WearableMetric): Promise<string | null> {
  const connections = await prisma.wearableConnection.findMany({
    where: { userId },
    select: {
      status: true,
      isActive: true,
      healthConsentAt: true,
      healthRevokedAt: true,
      coachConsentAt: true,
      coachRevokedAt: true,
      grantedCategories: true,
    },
  });
  if (connections.length === 0) return null;
  let revoked = false;
  let disconnected = false;
  let inactive = false;
  for (const connection of connections) {
    if (!connection.isActive) inactive = true;
    if (connection.status === "DISCONNECTED") disconnected = true;
    if (connection.healthRevokedAt) revoked = true;
    try {
      assertWearableConsent(
        consentStateFromRow(connection),
        "display",
        categoryForMetric(metric)
      );
      if (connection.isActive) return null;
    } catch (error) {
      if (!(error instanceof ConsentDeniedError)) throw error;
    }
  }
  if (revoked) return "Freigabe widerrufen";
  if (disconnected) return "Verbindung getrennt";
  if (inactive) return "Verbindung inaktiv";
  return "Keine Freigabe";
}

export async function upsertMeasurementForUser(
  row: NormalizedMeasurement
): Promise<"created" | "updated"> {
  const connection = await prisma.wearableConnection.findFirst({
    where: { id: row.connectionId, userId: row.userId },
    select: { id: true },
  });
  if (!connection) {
    throw new Error("Verbindung gehört nicht zu diesem Benutzer");
  }

  const existing = await prisma.wearableMeasurement.findUnique({
    where: {
      connectionId_deduplicationKey: {
        connectionId: row.connectionId,
        deduplicationKey: row.deduplicationKey,
      },
    },
    select: { id: true, userId: true },
  });
  if (existing && existing.userId !== row.userId) {
    throw new Error("Duplikatschlüssel gehört einem anderen Benutzer");
  }

  if (existing) {
    await prisma.wearableMeasurement.update({
      where: { id: existing.id },
      data: {
        value: row.value,
        unit: row.unit,
        endAt: row.endAt ?? null,
        source: row.source ?? null,
        deviceName: row.deviceName ?? null,
        sourceTimezone: row.sourceTimezone ?? null,
        aggregationType: row.aggregationType,
        importedAt: new Date(),
      },
    });
    return "updated";
  }

  await prisma.wearableMeasurement.create({
    data: {
      userId: row.userId,
      connectionId: row.connectionId,
      metricType: row.metricType,
      value: row.value,
      unit: row.unit,
      startAt: row.startAt,
      endAt: row.endAt ?? null,
      source: row.source ?? null,
      deviceName: row.deviceName ?? null,
      externalSampleId: row.externalSampleId ?? null,
      deduplicationKey: row.deduplicationKey,
      sourceTimezone: row.sourceTimezone ?? null,
      aggregationType: row.aggregationType,
    },
  });
  return "created";
}
