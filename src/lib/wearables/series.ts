import {
  prefersAverage,
  summarizeHeartRate,
  summarizeSummableDay,
  type DayReading,
  type HeartObservation,
} from "@/lib/wearables/aggregation";
import type { AggregationType, WearableMetric } from "@/lib/wearables/constants";
import type { ChartRange } from "@/lib/progress-chart-utils";
import { calendarDayInTimeZone, shiftCalendarDay, zonedDayRange } from "@/lib/wearables/time";

export const SERIES_POINT_CAP = 120;

export type SeriesRow = DayReading & HeartObservation & { id?: string };

export type ChartSeries = {
  points: { label: string; value: number }[];
  resolution: "samples" | "days" | "months" | "years";
  limitation: string | null;
};

/**
 * The previous steps chart kept only the first 500 rows after a five-year cutoff.
 * Ascending order then dropped the newest rows. A point older than five years disappeared.
 */
export function legacyAscendingWindow<T extends { startAt: Date }>(
  rows: T[],
  now: Date,
  limit = 500
): T[] {
  const start = new Date(now);
  start.setFullYear(start.getFullYear() - 5);
  return rows
    .filter((row) => row.startAt >= start)
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())
    .slice(0, limit);
}

/** Tag is the local calendar day. Woche, Monat and Jahr are rolling local windows. Gesamt starts at the first stored value. */
export function seriesBounds(input: {
  range: ChartRange;
  timeZone: string;
  now: Date;
  earliest: Date | null;
}): { from: Date; to: Date } | null {
  const today = calendarDayInTimeZone(input.now, input.timeZone);
  const end = zonedDayRange(today, input.timeZone).to;
  if (input.range === "all") {
    if (!input.earliest) return null;
    const firstDay = calendarDayInTimeZone(input.earliest, input.timeZone);
    return { from: zonedDayRange(firstDay, input.timeZone).from, to: end };
  }
  const back = input.range === "day" ? 0 : input.range === "week" ? 6 : input.range === "month" ? 29 : 364;
  const startDay = shiftCalendarDay(today, -back);
  return { from: zonedDayRange(startDay, input.timeZone).from, to: end };
}

function dayValue(metric: WearableMetric, rows: SeriesRow[]): number | null {
  if (prefersAverage(metric)) return summarizeHeartRate(rows).averageBpm;
  return summarizeSummableDay(rows, { truncated: false }).value;
}

function plottable(rows: SeriesRow[]): SeriesRow[] {
  const filtered = rows.filter(
    (row) => row.externalSampleId !== "stat:min" && row.externalSampleId !== "stat:max"
  );
  return filtered.length > 0 ? filtered : rows;
}

function localTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("de-AT", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(instant);
}

/**
 * Day view keeps the stored resolution. A daily total is not expanded into hours.
 * Longer views omit days without data instead of drawing a line across the gap.
 * More than 120 points are grouped, and the first and last buckets stay.
 */
export function buildChartSeries(input: {
  metric: WearableMetric;
  range: ChartRange;
  timeZone: string;
  rows: SeriesRow[];
  truncated: boolean;
}): ChartSeries {
  const rows = plottable(input.rows);
  if (rows.length === 0) {
    return {
      points: [],
      resolution: "days",
      limitation: input.truncated ? "Der Zeitraum ist unvollständig." : null,
    };
  }

  if (input.range === "day") {
    const fine = rows.filter(
      (row) =>
        row.aggregationType === "SAMPLE" ||
        row.aggregationType === "HOURLY" ||
        row.aggregationType === "INTERVAL"
    );
    if (fine.length > 0) {
      return {
        resolution: "samples",
        limitation: rows.some((row) => row.aggregationType === "DAILY")
          ? "Der Tageswert wird nicht zusätzlich zu den Einzelwerten gezeichnet."
          : input.truncated
            ? "Der Zeitraum ist unvollständig."
            : null,
        points: [...fine]
          .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())
          .map((row) => ({
            label: localTime(row.startAt, input.timeZone),
            value: row.value,
          })),
      };
    }
    const value = dayValue(input.metric, rows);
    const label = calendarDayInTimeZone(rows[0]?.startAt ?? new Date(), input.timeZone);
    return {
      resolution: "days",
      limitation: input.truncated ? "Der Zeitraum ist unvollständig." : null,
      points: value == null ? [] : [{ label, value }],
    };
  }

  const byDay = new Map<string, SeriesRow[]>();
  for (const row of rows) {
    const label = calendarDayInTimeZone(row.startAt, input.timeZone);
    const list = byDay.get(label) ?? [];
    list.push(row);
    byDay.set(label, list);
  }
  const days = [...byDay.keys()].sort();
  let resolution: ChartSeries["resolution"] = "days";
  if (input.range === "year") resolution = "months";
  if (input.range === "all" && days.length > SERIES_POINT_CAP) {
    const months = new Set(days.map((day) => day.slice(0, 7)));
    resolution = months.size > SERIES_POINT_CAP ? "years" : "months";
  }
  const grouped = new Map<string, SeriesRow[]>();
  for (const day of days) {
    const key =
      resolution === "years" ? day.slice(0, 4) : resolution === "months" ? day.slice(0, 7) : day;
    const list = grouped.get(key) ?? [];
    list.push(...(byDay.get(day) ?? []));
    grouped.set(key, list);
  }
  const points: { label: string; value: number }[] = [];
  for (const [label, list] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const perDay = new Map<string, SeriesRow[]>();
    for (const row of list) {
      const day = calendarDayInTimeZone(row.startAt, input.timeZone);
      const bucket = perDay.get(day) ?? [];
      bucket.push(row);
      perDay.set(day, bucket);
    }
    const values = [...perDay.values()]
      .map((dayRows) => dayValue(input.metric, dayRows))
      .filter((value): value is number => value != null);
    if (values.length === 0) continue;
    const value = prefersAverage(input.metric)
      ? values.reduce((sum, item) => sum + item, 0) / values.length
      : values.reduce((sum, item) => sum + item, 0);
    points.push({ label, value });
  }
  return {
    points,
    resolution,
    limitation: input.truncated
      ? "Zwischentage können fehlen. Der älteste und der neueste gespeicherte Wert bleiben enthalten."
      : null,
  };
}

const STALE_MS = 36 * 60 * 60 * 1000;

export function seriesFreshness(latestAt: Date | null, now: Date): "current" | "stale" | null {
  if (!latestAt) return null;
  return now.getTime() - latestAt.getTime() > STALE_MS ? "stale" : "current";
}

export function seriesIncludesEnds(
  points: { label: string }[],
  oldest: string,
  newest: string
): boolean {
  if (points.length === 0) return false;
  const labels = points.map((point) => point.label);
  return labels.some((label) => oldest.startsWith(label) || label.startsWith(oldest.slice(0, 7))) &&
    labels.some((label) => newest.startsWith(label) || label.startsWith(newest.slice(0, 7)));
}

export type { AggregationType };
