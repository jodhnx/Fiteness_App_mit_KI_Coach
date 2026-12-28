import {
  SUMMABLE_METRICS,
  type AggregationType,
  type WearableMetric,
} from "@/lib/wearables/constants";

/**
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

export type HeartRole = "sample" | "group-mean" | "documented-min" | "documented-max";

export type HeartObservation = {
  value: number;
  aggregationType: AggregationType;
  sampleCount?: number | null;
  role?: HeartRole;
  externalSampleId?: string | null;
};

export type HeartSummary = {
  averageBpm: number | null;
  minBpm: number | null;
  maxBpm: number | null;
  basis: "samples" | "weighted-means" | "single-mean" | "unavailable";
  limitation: string | null;
};

export function heartRole(row: HeartObservation): HeartRole {
  if (row.role) return row.role;
  if (row.externalSampleId === "stat:min") return "documented-min";
  if (row.externalSampleId === "stat:max") return "documented-max";
  if (row.externalSampleId === "stat:mean") return "group-mean";
  if (row.aggregationType === "SAMPLE") return "sample";
  return "group-mean";
}

/**
 * Does not invent minima or maxima from an average.
 * Samples and group means are never averaged together.
 * Group means are weighted only when every one has a sample count.
 */
export function summarizeHeartRate(rows: HeartObservation[]): HeartSummary {
  const empty: HeartSummary = {
    averageBpm: null,
    minBpm: null,
    maxBpm: null,
    basis: "unavailable",
    limitation: null,
  };
  if (rows.length === 0) return empty;
  const samples = rows.filter((row) => heartRole(row) === "sample");
  const means = rows.filter((row) => heartRole(row) === "group-mean");
  const minima = rows.filter((row) => heartRole(row) === "documented-min").map((row) => row.value);
  const maxima = rows.filter((row) => heartRole(row) === "documented-max").map((row) => row.value);
  const documentedMin = minima.length ? Math.min(...minima) : null;
  const documentedMax = maxima.length ? Math.max(...maxima) : null;

  if (samples.length > 0) {
    const weighted = samples.every((row) => row.sampleCount != null && row.sampleCount > 0);
    const weight = weighted
      ? samples.reduce((sum, row) => sum + (row.sampleCount ?? 0), 0)
      : samples.length;
    const average =
      weight === 0
        ? null
        : samples.reduce(
            (sum, row) => sum + row.value * (weighted ? (row.sampleCount ?? 0) : 1),
            0
          ) / weight;
    return {
      averageBpm: average,
      minBpm: documentedMin ?? Math.min(...samples.map((row) => row.value)),
      maxBpm: documentedMax ?? Math.max(...samples.map((row) => row.value)),
      basis: "samples",
      limitation:
        means.length > 0
          ? "Gruppenmittel wurden nicht mit Stichproben gemittelt."
          : null,
    };
  }

  if (means.length === 1 && (means[0]?.sampleCount == null || means[0].sampleCount <= 0)) {
    return {
      averageBpm: means[0]?.value ?? null,
      minBpm: documentedMin,
      maxBpm: documentedMax,
      basis: "single-mean",
      limitation: null,
    };
  }

  if (means.length > 0 && !means.every((row) => row.sampleCount != null && row.sampleCount > 0)) {
    return {
      averageBpm: means.reduce((sum, row) => sum + row.value, 0) / means.length,
      minBpm: documentedMin,
      maxBpm: documentedMax,
      basis: "weighted-means",
      limitation: null,
    };
  }

  if (means.length > 0 && means.every((row) => row.sampleCount != null && row.sampleCount > 0)) {
    const weight = means.reduce((sum, row) => sum + (row.sampleCount ?? 0), 0);
    return {
      averageBpm:
        means.reduce((sum, row) => sum + row.value * (row.sampleCount ?? 0), 0) / weight,
      minBpm: documentedMin,
      maxBpm: documentedMax,
      basis: "weighted-means",
      limitation: null,
    };
  }

  const documented = [...minima, ...maxima];
  if (documented.length > 0) {
    return {
      averageBpm: documented.reduce((sum, value) => sum + value, 0) / documented.length,
      minBpm: documentedMin,
      maxBpm: documentedMax,
      basis: "weighted-means",
      limitation: null,
    };
  }

  return {
    averageBpm: null,
    minBpm: documentedMin,
    maxBpm: documentedMax,
    basis: "unavailable",
    limitation:
      means.length > 1
        ? "Gruppenmittel ohne Stichprobenumfang werden nicht gemittelt."
        : null,
  };
}

export function aggregateMetricValues(
  metric: WearableMetric,
  rows: { value: number; aggregationType: AggregationType }[]
): number | null {
  if (rows.length === 0) return null;
  const policy = combinePolicy({
    metric,
    aggregations: rows.map((row) => row.aggregationType),
  });
  if (policy === "do-not-combine") return null;
  if (policy === "prefer-daily") {
    const daily = rows.filter((row) => row.aggregationType === "DAILY");
    return daily.reduce((sum, row) => sum + row.value, 0);
  }
  if (policy === "average") {
    if (metric === "HEART_RATE" || metric === "RESTING_HEART_RATE") {
      return summarizeHeartRate(rows).averageBpm;
    }
    return rows.reduce((sum, row) => sum + row.value, 0) / rows.length;
  }
  return rows.reduce((sum, row) => sum + row.value, 0);
}

/** One point per local calendar day. Days without a value are omitted, not zero. */
export function groupSummableByLocalDay(
  metric: WearableMetric,
  rows: { value: number; aggregationType: AggregationType; startAt: Date }[]
): { label: string; value: number }[] {
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const label = row.startAt.toLocaleDateString("sv-SE");
    const list = groups.get(label) ?? [];
    list.push(row);
    groups.set(label, list);
  }
  const points: { label: string; value: number }[] = [];
  for (const [label, list] of groups) {
    const value = aggregateMetricValues(metric, list);
    if (value == null) continue;
    points.push({ label, value });
  }
  return points;
}

export type DayReading = {
  value: number;
  aggregationType: AggregationType;
  connectionId: string;
  startAt: Date;
  endAt: Date | null;
};

/**
 * One local day. Daily totals win over samples of the same connection.
 * Two connections are not added. Equal values stay once. Conflicts stay empty.
 * Intervals without an end, or overlapping intervals, are not summed.
 */
export function summarizeSummableDay(
  rows: DayReading[],
  options: { truncated: boolean }
): { value: number | null; limitation: string | null } {
  if (options.truncated) {
    return { value: null, limitation: "Zu viele Einzelwerte für einen vollständigen Tag." };
  }
  if (rows.length === 0) return { value: null, limitation: null };
  const byConnection = new Map<string, DayReading[]>();
  for (const row of rows) {
    const list = byConnection.get(row.connectionId) ?? [];
    list.push(row);
    byConnection.set(row.connectionId, list);
  }
  const totals: number[] = [];
  for (const list of byConnection.values()) {
    const one = summarizeConnectionDay(list);
    if (one.value == null) return one;
    totals.push(one.value);
  }
  const first = totals[0];
  if (first == null) return { value: null, limitation: null };
  if (totals.every((value) => value === first)) return { value: first, limitation: null };
  return { value: null, limitation: "Quellen widersprechen sich und werden nicht addiert." };
}

function summarizeConnectionDay(rows: DayReading[]): { value: number | null; limitation: string | null } {
  const daily = rows.filter((row) => row.aggregationType === "DAILY");
  if (daily.length > 0) {
    const latest = [...daily].sort((a, b) => a.startAt.getTime() - b.startAt.getTime()).at(-1);
    if (latest?.value == null) {
      return { value: null, limitation: "Tageswert fehlt." };
    }
    return { value: latest.value, limitation: null };
  }
  if (rows.some((row) => row.endAt == null)) {
    return { value: null, limitation: "Ohne Intervallende ist eine Summe nicht belegt." };
  }
  const sorted = [...rows].sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1];
    const current = sorted[index];
    if (previous?.endAt && current && current.startAt < previous.endAt) {
      return { value: null, limitation: "Überlappende Intervalle werden nicht addiert." };
    }
  }
  return {
    value: rows.reduce((sum, row) => sum + row.value, 0),
    limitation: null,
  };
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
