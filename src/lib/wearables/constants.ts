/** Canonical wearable metrics. HRV methods stay separate. */

export const WEARABLE_METRICS = [
  "STEPS",
  "ACTIVE_ENERGY",
  "RESTING_ENERGY",
  "HEART_RATE",
  "RESTING_HEART_RATE",
  "HRV_SDNN",
  "HRV_RMSSD",
  "SLEEP_DURATION",
  "DISTANCE",
  "EXERCISE_DURATION",
  "BLOOD_OXYGEN",
  "RESPIRATORY_RATE",
  "BODY_WEIGHT",
  "BODY_FAT_PERCENTAGE",
  "FLOORS_CLIMBED",
  "VO2_MAX",
] as const;

export type WearableMetric = (typeof WEARABLE_METRICS)[number];

export const STANDARD_UNIT: Record<WearableMetric, string> = {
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

export const AGGREGATION_TYPES = [
  "SAMPLE",
  "INTERVAL",
  "HOURLY",
  "DAILY",
  "AVERAGE",
  "SUM",
] as const;

export type AggregationType = (typeof AGGREGATION_TYPES)[number];

/** Summing these across overlapping windows double-counts. */
export const SUMMABLE_METRICS = new Set<WearableMetric>([
  "STEPS",
  "ACTIVE_ENERGY",
  "RESTING_ENERGY",
  "DISTANCE",
  "EXERCISE_DURATION",
  "FLOORS_CLIMBED",
]);

export const CONNECTION_STATUSES = [
  "NOT_CONFIGURED",
  "PENDING",
  "CONNECTED",
  "SYNCING",
  "ERROR",
  "DISCONNECTED",
] as const;

export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];

/** Sync logs older than this should be deleted by a later job. Not health data. */
export const SYNC_LOG_RETENTION_DAYS = 90;
