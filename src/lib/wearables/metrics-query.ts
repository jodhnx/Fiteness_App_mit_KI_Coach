import { WEARABLE_METRICS, type WearableMetric } from "@/lib/wearables/constants";

/** Inclusive bounds: a sample at `from` or `to` belongs to the window. */
export function parseMetricRange(
  fromRaw: string | null,
  toRaw: string | null
): { from: Date; to: Date } | null {
  const from = new Date(fromRaw ?? "");
  const to = new Date(toRaw ?? "");
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return null;
  }
  return { from, to };
}

/** Omitted limit is 100. Only positive integers up to 500 are accepted. */
export function parseMetricLimit(raw: string | null): number | null {
  if (raw == null || raw.trim() === "") return 100;
  if (!/^[1-9]\d*$/.test(raw.trim())) return null;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value > 500) return null;
  return value;
}

export function parseMetricName(raw: string | null): WearableMetric | null | "invalid" {
  if (raw == null || raw.trim() === "") return null;
  if (!WEARABLE_METRICS.includes(raw as WearableMetric)) return "invalid";
  return raw as WearableMetric;
}
