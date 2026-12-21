import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import type { ChartRange } from "@/lib/progress-chart-utils";
import type { WearableMetric } from "@/lib/wearables/constants";
import { WEARABLE_METRICS } from "@/lib/wearables/constants";
import {
  collectSeriesRows,
  collectSleepSessionsForUser,
  earliestMeasurementAt,
} from "@/lib/wearables/repository";
import { buildChartSeries, seriesBounds, seriesFreshness } from "@/lib/wearables/series";
import { inferSleepKind, summarizeSleepNights } from "@/lib/wearables/sleep-summary";
import { calendarDayInTimeZone } from "@/lib/wearables/time";

const RANGES = new Set<ChartRange>(["day", "week", "month", "year", "all"]);

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const url = new URL(req.url);
    const metric = url.searchParams.get("metric");
    const range = url.searchParams.get("range") as ChartRange | null;
    const timeZone = url.searchParams.get("timeZone")?.trim() ?? "";
    if (!metric || !WEARABLE_METRICS.includes(metric as WearableMetric)) {
      return jsonError("Unbekannter Messwert", 400);
    }
    if (!range || !RANGES.has(range) || !timeZone) {
      return jsonError("Zeitraum oder Zeitzone fehlt", 400);
    }
    const now = new Date();
    if (metric === "SLEEP_DURATION") {
      return jsonOk(await sleepSeries(session.user.id, range, timeZone, now));
    }
    let bounds: { from: Date; to: Date } | null;
    try {
      const earliest =
        range === "all"
          ? await earliestMeasurementAt({
              userId: session.user.id,
              metricType: metric as WearableMetric,
            })
          : null;
      bounds = seriesBounds({ range, timeZone, now, earliest });
    } catch {
      return jsonError("Zeitzone ist ungültig", 400);
    }
    if (!bounds) {
      return jsonOk({
        points: [],
        resolution: "days",
        limitation: null,
        hidden: null,
        unit: unitFor(metric),
        freshness: null,
        source: null,
        measuredAt: null,
      });
    }
    const collected = await collectSeriesRows({
      userId: session.user.id,
      metricType: metric as WearableMetric,
      from: bounds.from,
      to: bounds.to,
    });
    const series = buildChartSeries({
      metric: metric as WearableMetric,
      range,
      timeZone,
      rows: collected.rows,
      truncated: collected.truncated,
    });
    if (metric === "DISTANCE") {
      series.points = series.points.map((point) => ({
        ...point,
        value: Math.round((point.value / 1000) * 100) / 100,
      }));
    }
    const newest = collected.rows.reduce<(typeof collected.rows)[number] | null>((latest, row) => {
      if (!latest || row.startAt > latest.startAt) return row;
      return latest;
    }, null);
    return jsonOk({
      ...series,
      hidden: collected.hidden,
      unit: unitFor(metric),
      freshness: seriesFreshness(newest?.startAt ?? null, now),
      source: newest?.source ?? null,
      measuredAt: newest?.startAt.toISOString() ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

function unitFor(metric: string): string {
  if (metric === "ACTIVE_ENERGY") return "kcal";
  if (metric === "DISTANCE") return "km";
  if (metric === "SLEEP_DURATION") return "h";
  if (metric === "HEART_RATE" || metric === "RESTING_HEART_RATE") return "bpm";
  if (metric === "HRV_SDNN" || metric === "HRV_RMSSD") return "ms";
  if (metric === "BLOOD_OXYGEN" || metric === "BODY_FAT_PERCENTAGE") return "%";
  if (metric === "RESPIRATORY_RATE") return "Atemzüge/min";
  if (metric === "VO2_MAX") return "ml/kg/min";
  return "Schritte";
}

async function sleepSeries(userId: string, range: ChartRange, timeZone: string, now: Date) {
  let bounds: { from: Date; to: Date } | null;
  try {
    bounds = seriesBounds({
      range,
      timeZone,
      now,
      earliest: range === "all" ? new Date("2000-01-01T00:00:00.000Z") : null,
    });
  } catch {
    return {
      points: [],
      resolution: "days",
      limitation: "Zeitzone ist ungültig",
      hidden: null,
      unit: "h",
      freshness: null,
      source: null,
      measuredAt: null,
    };
  }
  if (!bounds) {
    return {
      points: [],
      resolution: "days",
      limitation: null,
      hidden: null,
      unit: "h",
      freshness: null,
      source: null,
      measuredAt: null,
    };
  }
  const collected = await collectSleepSessionsForUser({
    userId,
    from: bounds.from,
    to: bounds.to,
  });
  const sessions = collected.rows;
  const nights = summarizeSleepNights(
    sessions.map((row) => ({
      ...row,
      kind: inferSleepKind(row),
      timeZone: row.sourceTimezone || timeZone,
    }))
  );
  const today = calendarDayInTimeZone(now, timeZone);
  const points = nights
    .filter((night) => night.durationSec != null && night.wakeDay <= today)
    .map((night) => ({
      label: night.wakeDay,
      value: Math.round(((night.durationSec ?? 0) / 3600) * 10) / 10,
    }));
  const newest = sessions.reduce<(typeof sessions)[number] | null>((latest, row) => {
    if (!latest || row.endAt > latest.endAt) return row;
    return latest;
  }, null);
  return {
    points,
    resolution: "days",
    limitation: collected.truncated
      ? "Zwischentage können fehlen. Der älteste und der neueste gespeicherte Wert bleiben enthalten."
      : nights.some((night) => night.limitation)
        ? nights.find((night) => night.limitation)?.limitation ?? null
        : null,
    hidden: collected.hidden,
    unit: "h",
    freshness: seriesFreshness(newest?.endAt ?? null, now),
    source: newest?.source ?? null,
    measuredAt: newest?.endAt.toISOString() ?? null,
  };
}
