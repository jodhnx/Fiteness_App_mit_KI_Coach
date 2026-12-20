/**
 * Importer contract. This file does not describe a Health Auto Export JSON
 * body. That contract stays unverified until a real export sample exists.
 * Transport and origin stay separate.
 */

import type { AggregationType, WearableMetric } from "@/lib/wearables/constants";

export type WearableTransport =
  | "HEALTH_AUTO_EXPORT"
  | "GARMIN"
  | "FITBIT"
  | "STRAVA"
  | "HEALTH_CONNECT"
  | "ZEPP"
  | "OTHER";

export type WearableOrigin = {
  platform: string | null;
  deviceName: string | null;
};

export type ProviderErrorCode =
  | "NOT_IMPLEMENTED"
  | "INVALID_PAYLOAD"
  | "UNKNOWN_METRIC"
  | "UNIT"
  | "TIME"
  | "CONSENT";

export type ProviderFailure = {
  ok: false;
  code: ProviderErrorCode;
  message: string;
};

/** Canonical measurement before it is bound to a user connection. */
export type ProviderMeasurement = {
  metricType: WearableMetric;
  value: number;
  unit: string;
  startAt: string;
  endAt: string | null;
  aggregationType: AggregationType;
  source: string | null;
  deviceName: string | null;
  externalSampleId: string | null;
  sourceTimezone: string | null;
  /** Present only when the source reported a sample count for a group mean. */
  sampleCount?: number | null;
};

export type ProviderWorkout = {
  externalId: string | null;
  sport: string;
  startAt: string;
  endAt: string | null;
  durationSec: number;
  distanceM: number | null;
  activeEnergyKcal: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  source: string | null;
  deviceName: string | null;
};

export type ProviderSleep = {
  /** Summary and its segments must not be added together. */
  kind: "summary" | "segment";
  externalId: string | null;
  startAt: string;
  endAt: string;
  durationSec: number;
  awakeSec: number | null;
  lightSec: number | null;
  deepSec: number | null;
  remSec: number | null;
  unspecifiedSec: number | null;
  source: string | null;
  deviceName: string | null;
  sourceTimezone: string | null;
};

export type ProviderParseSuccess = {
  ok: true;
  origin: WearableOrigin;
  measurements: ProviderMeasurement[];
  workouts: ProviderWorkout[];
  sleep: ProviderSleep[];
  failures: ProviderFailure[];
};

export type ProviderParseResult = ProviderParseSuccess | ProviderFailure;

export type WearableImporter = {
  transport: WearableTransport;
  implemented: boolean;
  /** Must not invent samples. Unimplemented transports return NOT_IMPLEMENTED. */
  parse(payload: unknown): ProviderParseResult;
};

export function notImplemented(transport: WearableTransport): ProviderFailure {
  return {
    ok: false,
    code: "NOT_IMPLEMENTED",
    message: `${transport} hat noch keinen geprüften Import`,
  };
}
