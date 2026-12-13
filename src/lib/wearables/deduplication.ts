import type { AggregationType, WearableMetric } from "@/lib/wearables/constants";

export type DedupInput = {
  connectionId: string;
  metricType: WearableMetric | string;
  aggregationType: AggregationType;
  startAt: Date;
  endAt?: Date | null;
  source?: string | null;
  deviceName?: string | null;
  externalSampleId?: string | null;
};

/**
 * Stable key. Value is intentionally excluded so a corrected day total updates
 * the same row instead of inserting a second one.
 * connectionId scopes the key to one user connection.
 */
export function buildDeduplicationKey(input: DedupInput): string {
  const external = input.externalSampleId?.trim();
  if (external) {
    return ["ext", input.connectionId, input.metricType, external].join("|");
  }
  return [
    "win",
    input.connectionId,
    input.metricType,
    input.aggregationType,
    input.startAt.toISOString(),
    input.endAt?.toISOString() ?? "",
    (input.source ?? "").trim().toLowerCase(),
    (input.deviceName ?? "").trim().toLowerCase(),
  ].join("|");
}

export function intervalsOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Same connection + metric + overlapping DAILY/SUM windows must not be added.
 * Identical keys are updates. Different devices or ranges stay separate.
 */
export function classifyImport(input: {
  incomingKey: string;
  existingKey: string | null;
  incomingAggregation: AggregationType;
  existingAggregation: AggregationType | null;
  overlap: boolean;
}): "insert" | "update" | "reject-overlap" {
  if (input.existingKey && input.existingKey === input.incomingKey) return "update";
  const aggregate =
    input.incomingAggregation === "DAILY" ||
    input.incomingAggregation === "SUM" ||
    input.incomingAggregation === "HOURLY";
  if (
    aggregate &&
    input.overlap &&
    input.existingAggregation &&
    (input.existingAggregation === "DAILY" ||
      input.existingAggregation === "SUM" ||
      input.existingAggregation === "HOURLY" ||
      input.existingAggregation === "SAMPLE")
  ) {
    return "reject-overlap";
  }
  return "insert";
}
