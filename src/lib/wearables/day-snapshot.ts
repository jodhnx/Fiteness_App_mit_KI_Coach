import { prisma } from "@/lib/prisma";
import {
  prefersAverage,
  summarizeHeartRate,
  summarizeSummableDay,
  type DayReading,
} from "@/lib/wearables/aggregation";
import { WEARABLE_METRICS, type WearableMetric } from "@/lib/wearables/constants";
import { listDayReadingsForUser, listSleepSessionsForUser } from "@/lib/wearables/repository";
import { inferSleepKind, summarizeSleepNights } from "@/lib/wearables/sleep-summary";
import { calendarDayInTimeZone, shiftCalendarDay, zonedDayRange } from "@/lib/wearables/time";

export const HEALTH_DISPLAY_TIMEZONE = "Europe/Vienna";

export type MetricDayValue = {
  value: number | null;
  unit: string;
  limitation: string | null;
  source: string | null;
  measuredAt: string | null;
};

export type WearableDaySnapshot = {
  day: string;
  timeZone: string;
  metrics: Record<WearableMetric, MetricDayValue>;
  sleepHours: number | null;
  sleepDeepHours: number | null;
  sleepRemHours: number | null;
  sleepLightHours: number | null;
  sleepWakeDay: string | null;
  latestMeasurementAt: string | null;
  sources: string[];
};

const UNITS: Record<WearableMetric, string> = {
  STEPS: "count",
  ACTIVE_ENERGY: "kcal",
  RESTING_ENERGY: "kcal",
  HEART_RATE: "bpm",
  RESTING_HEART_RATE: "bpm",
  HRV_SDNN: "ms",
  HRV_RMSSD: "ms",
  SLEEP_DURATION: "s",
  DISTANCE: "m",
  EXERCISE_DURATION: "s",
  BLOOD_OXYGEN: "%",
  RESPIRATORY_RATE: "breaths/min",
  BODY_WEIGHT: "kg",
  BODY_FAT_PERCENTAGE: "%",
  FLOORS_CLIMBED: "count",
  VO2_MAX: "ml/kg/min",
};

function emptyMetric(metric: WearableMetric): MetricDayValue {
  return { value: null, unit: UNITS[metric], limitation: null, source: null, measuredAt: null };
}

function latestReading(rows: DayReading[]): DayReading | null {
  if (rows.length === 0) return null;
  return [...rows].sort((a, b) => a.startAt.getTime() - b.startAt.getTime()).at(-1) ?? null;
}

function summarizeAverageDay(rows: DayReading[]): { value: number | null; limitation: string | null } {
  if (rows.length === 0) return { value: null, limitation: null };
  const daily = rows.filter((row) => row.aggregationType === "DAILY" || row.aggregationType === "AVERAGE");
  const pool = daily.length > 0 ? daily : rows;
  const values = pool.map((row) => row.value).filter((value) => Number.isFinite(value));
  if (values.length === 0) return { value: null, limitation: null };
  if (daily.length > 1 && daily.some((row) => row.value !== daily[0]?.value)) {
    return { value: null, limitation: "Tageswerte derselben Verbindung widersprechen sich." };
  }
  const sum = values.reduce((acc, value) => acc + value, 0);
  return { value: sum / values.length, limitation: null };
}

async function loadMetric(
  userId: string,
  metric: WearableMetric,
  from: Date,
  to: Date
): Promise<MetricDayValue> {
  const result = await listDayReadingsForUser({
    userId,
    metricType: metric,
    from,
    to,
    limit: 500,
  });
  if (result.hidden) {
    return { ...emptyMetric(metric), limitation: result.hidden };
  }
  const rows = result.rows as DayReading[];
  if (rows.length === 0) return emptyMetric(metric);

  let value: number | null = null;
  let limitation: string | null = null;
  if (metric === "HEART_RATE") {
    const heart = summarizeHeartRate(rows);
    value = heart.averageBpm;
    limitation = heart.limitation;
  } else if (prefersAverage(metric)) {
    const summary = summarizeAverageDay(rows);
    value = summary.value;
    limitation = summary.limitation;
  } else {
    const summary = summarizeSummableDay(rows, { truncated: result.truncated });
    value = summary.value;
    limitation = summary.limitation;
  }

  const last = latestReading(rows);
  const sources = [...new Set(result.rows.map((row) => row.source).filter(Boolean))] as string[];
  return {
    value,
    unit: UNITS[metric],
    limitation,
    source: sources.length === 1 ? sources[0] ?? null : sources.length > 1 ? sources.join(", ") : null,
    measuredAt: last?.startAt.toISOString() ?? null,
  };
}

export async function loadWearableDaySnapshot(
  userId: string,
  options?: { day?: string; timeZone?: string }
): Promise<WearableDaySnapshot> {
  const timeZone = options?.timeZone?.trim() || HEALTH_DISPLAY_TIMEZONE;
  const day = options?.day ?? calendarDayInTimeZone(new Date(), timeZone);
  const range = zonedDayRange(day, timeZone);
  const lookback = zonedDayRange(shiftCalendarDay(day, -2), timeZone);

  const metricEntries = await Promise.all(
    WEARABLE_METRICS.map(async (metric) => [metric, await loadMetric(userId, metric, range.from, range.to)] as const)
  );
  const metrics = Object.fromEntries(metricEntries) as Record<WearableMetric, MetricDayValue>;

  const sleepRows = await listSleepSessionsForUser({
    userId,
    from: lookback.from,
    to: range.to,
    limit: 100,
  });
  const nights = summarizeSleepNights(
    sleepRows.map((row) => ({
      ...row,
      kind: inferSleepKind(row),
      timeZone: row.sourceTimezone || timeZone,
    }))
  );
  const night =
    nights.find((item) => item.wakeDay === day && item.durationSec != null) ??
    nights.filter((item) => item.durationSec != null).at(-1) ??
    null;

  const measured = Object.values(metrics)
    .map((item) => item.measuredAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1) ?? null;
  const sources = [...new Set(Object.values(metrics).map((item) => item.source).filter(Boolean))] as string[];

  return {
    day,
    timeZone,
    metrics,
    sleepHours: night?.durationSec != null ? night.durationSec / 3600 : metrics.SLEEP_DURATION.value != null
      ? metrics.SLEEP_DURATION.value / 3600
      : null,
    sleepDeepHours: night?.deepSec != null ? night.deepSec / 3600 : null,
    sleepRemHours: night?.remSec != null ? night.remSec / 3600 : null,
    sleepLightHours: night?.lightSec != null ? night.lightSec / 3600 : null,
    sleepWakeDay: night?.wakeDay ?? null,
    latestMeasurementAt: measured,
    sources,
  };
}

export async function loadWearableImportDiagnostics(userId: string) {
  const [connection, lastLog, counts, latest] = await Promise.all([
    prisma.wearableConnection.findFirst({
      where: { userId, provider: "HEALTH_AUTO_EXPORT", status: { not: "DISCONNECTED" } },
      select: {
        status: true,
        lastSyncAt: true,
        lastSyncAttemptAt: true,
        lastErrorCode: true,
        displayName: true,
      },
    }),
    prisma.wearableSyncLog.findFirst({
      where: { userId },
      orderBy: { startedAt: "desc" },
      select: {
        startedAt: true,
        status: true,
        receivedCount: true,
        createdCount: true,
        updatedCount: true,
        duplicateCount: true,
        invalidCount: true,
        errorCode: true,
        errorMessage: true,
      },
    }),
    prisma.wearableMeasurement.groupBy({
      by: ["metricType"],
      where: { userId },
      _count: { _all: true },
      _max: { startAt: true },
    }),
    prisma.wearableMeasurement.findFirst({
      where: { userId },
      orderBy: { startAt: "desc" },
      select: { startAt: true, source: true, metricType: true },
    }),
  ]);

  return {
    connected: connection?.status === "CONNECTED",
    status: connection?.status ?? "NOT_CONFIGURED",
    lastSyncAt: connection?.lastSyncAt?.toISOString() ?? lastLog?.startedAt.toISOString() ?? null,
    lastAttemptAt: connection?.lastSyncAttemptAt?.toISOString() ?? null,
    lastError: connection?.lastErrorCode ?? lastLog?.errorCode ?? null,
    receivedTypes: counts.map((row) => row.metricType),
    storedCount: counts.reduce((sum, row) => sum + row._count._all, 0),
    skipped: lastLog
      ? {
          invalid: lastLog.invalidCount,
          duplicates: lastLog.duplicateCount,
          reason: lastLog.errorMessage,
        }
      : null,
    source: latest?.source ?? "HEALTH_AUTO_EXPORT",
    lastMeasurementAt: latest?.startAt.toISOString() ?? null,
    lastImport: lastLog
      ? {
          at: lastLog.startedAt.toISOString(),
          status: lastLog.status,
          created: lastLog.createdCount,
          updated: lastLog.updatedCount,
        }
      : null,
  };
}
