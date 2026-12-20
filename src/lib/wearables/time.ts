/**
 * Wearable timestamps stay UTC in Postgres.
 * Local calendar days reuse the app timezone offset model from nutrition-day.
 */

import { localDayRangeUtc, nutritionDayUtc } from "@/lib/nutrition-day";

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

export function calendarDayInTimeZone(instant: Date, timeZone: string): string {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(instant);
  } catch {
    throw new Error(`Unbekannte Zeitzone „${timeZone}“`);
  }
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

export function shiftCalendarDay(ymd: string, days: number): string {
  const match = YMD.exec(ymd);
  if (!match || !Number.isInteger(days)) throw new Error("Ungültiges Datum");
  const cursor = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  cursor.setUTCDate(cursor.getUTCDate() + days);
  return cursor.toISOString().slice(0, 10);
}

function nextCalendarDay(ymd: string): string {
  const match = YMD.exec(ymd);
  if (!match) throw new Error("Ungültiges Datum");
  return shiftCalendarDay(ymd, 1);
}

/**
 * Local calendar day in an IANA zone, including 23-hour and 25-hour transition days.
 * A fixed 24-hour offset is not used. A numeric source offset is not turned into a zone.
 */
export function zonedDayRange(ymd: string, timeZone: string): { from: Date; to: Date } {
  if (!YMD.test(ymd)) throw new Error("Ungültiges Datum");
  const from = firstInstantOfDay(ymd, timeZone);
  const to = new Date(firstInstantOfDay(nextCalendarDay(ymd), timeZone).getTime() - 1);
  if (!(to > from)) throw new Error("Leerer Tag");
  return { from, to };
}

function firstInstantOfDay(ymd: string, timeZone: string): Date {
  const anchor = Date.parse(`${ymd}T00:00:00Z`);
  if (Number.isNaN(anchor)) throw new Error("Ungültiges Datum");
  let lo = anchor - 14 * 60 * 60 * 1000;
  let hi = anchor + 14 * 60 * 60 * 1000;
  let seen = false;
  try {
    calendarDayInTimeZone(new Date(anchor), timeZone);
    seen = true;
  } catch {
    throw new Error(`Unbekannte Zeitzone „${timeZone}“`);
  }
  if (!seen) throw new Error(`Unbekannte Zeitzone „${timeZone}“`);
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    const day = calendarDayInTimeZone(new Date(mid), timeZone);
    if (day < ymd) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}
