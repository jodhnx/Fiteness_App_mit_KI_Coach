import {
  SUMMABLE_METRICS,
  type AggregationType,
  type WearableMetric,
} from "@/lib/wearables/constants";

/**
 * Rules for a later dashboard. Phase 1 does not query these for UI.
 * Samples and a DAILY total for the same window must never be added.
 */
export function canSum(metric: WearableMetric, aggregation: AggregationType): boolean {
  if (!SUMMABLE_METRICS.has(metric)) return false;
  return (
    aggregation === "SAMPLE" ||
    aggregation === "INTERVAL" ||
    aggregation === "HOURLY" ||
    aggregation === "DAILY" ||
    aggregation === "SUM"
  );
}

export function prefersAverage(metric: WearableMetric): boolean {
  return (
    metric === "HEART_RATE" ||
    metric === "RESTING_HEART_RATE" ||
    metric === "HRV_SDNN" ||
    metric === "HRV_RMSSD" ||
    metric === "BLOOD_OXYGEN" ||
    metric === "RESPIRATORY_RATE" ||
    metric === "VO2_MAX" ||
    metric === "BODY_FAT_PERCENTAGE"
  );
}

export function combinePolicy(input: {
  metric: WearableMetric;
  aggregations: AggregationType[];
}): "sum-non-overlapping" | "average" | "prefer-daily" | "do-not-combine" {
  if (prefersAverage(input.metric)) return "average";
  if (!SUMMABLE_METRICS.has(input.metric)) return "do-not-combine";
  if (input.aggregations.includes("DAILY") && input.aggregations.some((a) => a !== "DAILY")) {
    return "prefer-daily";
  }
  return "sum-non-overlapping";
}
