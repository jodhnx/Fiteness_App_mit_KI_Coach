/**
 * Wearable timestamps stay UTC in Postgres.
 * Local calendar days reuse the app timezone offset model from nutrition-day.
 */

import { localDayRangeUtc, nutritionDayUtc } from "@/lib/nutrition-day";

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

export function calendarDayInTimeZone(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const d = parts.find((p) => p.type === "day")?.value;
  if (!y || !m || !d) {
    throw new Error(`Zeitzone „${timeZone}“ konnte nicht angewendet werden`);
  }
  return `${y}-${m}-${d}`;
}

/** Inclusive local-day window. tzOffsetMinutes matches Date#getTimezoneOffset. */
export function localCalendarRange(
  ymd: string,
  tzOffsetMinutes: number
): { from: Date; to: Date } {
  if (!YMD.test(ymd)) throw new Error("Ungültiges Datum");
  return localDayRangeUtc(ymd, tzOffsetMinutes);
}

export function utcDate(iso: string): Date {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error("Ungültiger Zeitstempel");
  return d;
}

/**
 * Sleep is attributed to the local calendar day of wake time.
 * Duration is the interval length — not the count of calendar days touched.
 */
export function sleepInterval(input: {
  startAt: Date;
  endAt: Date;
  timeZone: string;
}): { durationSec: number; wakeDay: string; crossesMidnight: boolean } {
  const ms = input.endAt.getTime() - input.startAt.getTime();
  if (!(ms > 0)) throw new Error("Schlafende muss nach dem Beginn liegen");
  const startDay = calendarDayInTimeZone(input.startAt, input.timeZone);
  const wakeDay = calendarDayInTimeZone(input.endAt, input.timeZone);
  return {
    durationSec: Math.round(ms / 1000),
    wakeDay,
    crossesMidnight: startDay !== wakeDay,
  };
}

export function dayKeyUtc(ymd: string): Date {
  return nutritionDayUtc(ymd);
}
