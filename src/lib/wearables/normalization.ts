import { STANDARD_UNIT, type WearableMetric } from "@/lib/wearables/constants";
import { buildDeduplicationKey } from "@/lib/wearables/deduplication";
import { toStandardUnit, UnitConversionError } from "@/lib/wearables/units";
import {
  normalizedMeasurementSchema,
  type NormalizedMeasurement,
} from "@/lib/wearables/validation";
import type { AggregationType } from "@/lib/wearables/constants";

export type RawWearableSample = {
  userId: string;
  connectionId: string;
  connectionUserId: string;
  metricType: WearableMetric;
  value: number;
  unit: string;
  startAt: Date;
  endAt?: Date | null;
  source?: string | null;
  deviceName?: string | null;
  externalSampleId?: string | null;
  sourceTimezone?: string | null;
  aggregationType: AggregationType;
};

export function normalizeMeasurement(
  raw: RawWearableSample
): NormalizedMeasurement {
  if (raw.metricType === "HRV_RMSSD" || raw.metricType === "HRV_SDNN") {
    if (raw.unit.toLowerCase().includes("rmssd") && raw.metricType === "HRV_SDNN") {
      throw new UnitConversionError("RMSSD darf nicht als SDNN gespeichert werden");
    }
    if (raw.unit.toLowerCase().includes("sdnn") && raw.metricType === "HRV_RMSSD") {
      throw new UnitConversionError("SDNN darf nicht als RMSSD gespeichert werden");
    }
  }

  const converted = toStandardUnit(raw.metricType, raw.value, raw.unit);
  const deduplicationKey = buildDeduplicationKey({
    connectionId: raw.connectionId,
    metricType: raw.metricType,
    aggregationType: raw.aggregationType,
    startAt: raw.startAt,
    endAt: raw.endAt,
    source: raw.source,
    deviceName: raw.deviceName,
    externalSampleId: raw.externalSampleId,
  });

  return normalizedMeasurementSchema.parse({
    userId: raw.userId,
    connectionId: raw.connectionId,
    connectionUserId: raw.connectionUserId,
    metricType: raw.metricType,
    value: converted.value,
    unit: STANDARD_UNIT[raw.metricType],
    startAt: raw.startAt,
    endAt: raw.endAt ?? null,
    source: raw.source ?? null,
    deviceName: raw.deviceName ?? null,
    externalSampleId: raw.externalSampleId ?? null,
    deduplicationKey,
    sourceTimezone: raw.sourceTimezone ?? null,
    aggregationType: raw.aggregationType,
  });
}
