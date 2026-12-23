export type ChartRange = "day" | "week" | "month" | "year" | "all";

export type NutritionPoint = {
  date: string;
  label: string;
  calories: number;
  proteinG: number;
};

export type ChartPoint = { label: string; value: number; date?: string };

function parseDay(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00`);
}

function monthKey(isoDate: string): string {
  const d = parseDay(isoDate);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function weekStartKey(isoDate: string): string {
  const d = parseDay(isoDate);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function inRange(isoDate: string, range: ChartRange, latest: string): boolean {
  if (range === "all") return true;
  const end = parseDay(latest).getTime();
  const current = parseDay(isoDate).getTime();
  const days =
    range === "day" ? 1 : range === "week" ? 7 : range === "month" ? 31 : 366;
  return current >= end - (days - 1) * 86400000 && current <= end;
}

function latestDate(points: { date: string }[]): string | null {
  if (!points.length) return null;
  return [...points].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.date ?? null;
}

export function aggregateNutrition(
  points: NutritionPoint[],
  range: ChartRange,
  field: "calories" | "proteinG"
): ChartPoint[] {
  const latest = latestDate(points);
  if (!latest) return [];
  const filtered = points.filter((point) => inRange(point.date, range, latest));
  if (filtered.length === 0) return [];

  if (range === "day" || range === "week" || range === "month") {
    return filtered.map((point) => ({
      label: point.label,
      value: field === "calories" ? point.calories : point.proteinG,
      date: point.date,
    }));
  }

  const map = new Map<string, { sum: number; count: number }>();
  for (const point of filtered) {
    const key = monthKey(point.date);
    const prev = map.get(key) ?? { sum: 0, count: 0 };
    prev.sum += field === "calories" ? point.calories : point.proteinG;
    prev.count += 1;
    map.set(key, prev);
  }

  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, value]) => ({
      label: `${key.slice(5)} Ø`,
      value: Math.round(value.sum / Math.max(1, value.count)),
      date: key,
    }));
}

export function aggregateSumByRange(
  points: { date: string; label: string; value: number }[],
  range: ChartRange
): ChartPoint[] {
  const latest = latestDate(points);
  if (!latest) return [];
  const filtered = points.filter((point) => inRange(point.date, range, latest));
  if (filtered.length === 0) return [];

  if (range === "day" || range === "week") {
    const byDay = new Map<string, { label: string; value: number }>();
    for (const point of filtered) {
      const prev = byDay.get(point.date) ?? { label: point.label, value: 0 };
      prev.value += point.value;
      byDay.set(point.date, prev);
    }
    return [...byDay.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, value]) => ({
        label: value.label,
        value: Math.round(value.value),
        date,
      }));
  }

  const keyFn = range === "month" ? weekStartKey : monthKey;
  const map = new Map<string, number>();
  for (const point of filtered) {
    const key = keyFn(point.date);
    map.set(key, (map.get(key) ?? 0) + point.value);
  }

  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, value]) => ({
      label: range === "month" ? key.slice(5) : key.slice(5),
      value: Math.round(value),
      date: key,
    }));
}

export function averageOf(points: ChartPoint[]): number | null {
  if (!points.length) return null;
  return Math.round(points.reduce((sum, point) => sum + point.value, 0) / points.length);
}
