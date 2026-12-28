/**
 * Maps documented Health Auto Export metric JSON into canonical rows.
 * Does not persist, does not invent values, and does not treat workouts as parsed.
 */

import type { AggregationType } from "@/lib/wearables/constants";
import { toStandardUnit, UnitConversionError } from "@/lib/wearables/units";
import type {
  ProviderFailure,
  ProviderMeasurement,
  ProviderSleep,
} from "@/lib/wearables/providers/provider-interface";
import {
  isValidHaePoint,
  parseHealthAutoExportEnvelope,
} from "@/lib/wearables/providers/health-auto-export";

export type HaeGranularity = {
  summarized: boolean;
  grouping: "second" | "minute" | "hour" | "day";
};

export type HaeAdaptResult = {
  measurements: ProviderMeasurement[];
  sleep: ProviderSleep[];
  failures: ProviderFailure[];
};

/** Names follow the documented snake_case rule. All use the common qty/date/source points. */
const QTY_METRICS = {
  step_count: "STEPS",
  active_energy: "ACTIVE_ENERGY",
  basal_energy_burned: "RESTING_ENERGY",
  walking_running_distance: "DISTANCE",
  apple_exercise_time: "EXERCISE_DURATION",
  flights_climbed: "FLOORS_CLIMBED",
  resting_heart_rate: "RESTING_HEART_RATE",
  heart_rate_variability: "HRV_SDNN",
  blood_oxygen_saturation: "BLOOD_OXYGEN",
  respiratory_rate: "RESPIRATORY_RATE",
  vo2_max: "VO2_MAX",
  weight_body_mass: "BODY_WEIGHT",
  body_fat_percentage: "BODY_FAT_PERCENTAGE",
} as const;

export function haeDateToIso(raw: string): string {
  const match = raw.match(
    /^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}:\d{2}) ([+-]\d{4}))?$/
  );
  if (!match?.[2] || !match[3]) {
    throw new Error("Datum ohne Uhrzeit und Offset");
  }
  const offset = `${match[3].slice(0, 3)}:${match[3].slice(3)}`;
  const instant = new Date(`${match[1]}T${match[2]}${offset}`);
  if (Number.isNaN(instant.getTime())) throw new Error("Unlesbares Datum");
  return instant.toISOString();
}

function groupingOf(input: HaeGranularity): AggregationType {
  if (!input.summarized) return "SAMPLE";
  if (input.grouping === "day") return "DAILY";
  if (input.grouping === "hour") return "HOURLY";
  return "INTERVAL";
}

function failure(code: ProviderFailure["code"], message: string): ProviderFailure {
  return { ok: false, code, message };
}

export function adaptHealthAutoExport(
  payload: unknown,
  granularity: HaeGranularity
): HaeAdaptResult {
  const parsed = parseHealthAutoExportEnvelope(payload);
  const measurements: ProviderMeasurement[] = [];
  const sleep: ProviderSleep[] = [];
  const failures: ProviderFailure[] = [];
  if (!parsed.ok) {
    return { measurements, sleep, failures: [failure("INVALID_PAYLOAD", parsed.message)] };
  }

  const aggregation = groupingOf(granularity);
  for (const metric of parsed.value.data.metrics ?? []) {
    if (metric.name === "blood_pressure") {
      failures.push(
        failure("UNKNOWN_METRIC", "blood_pressure ist dokumentiert, aber kein kanonischer Messwert")
      );
      continue;
    }
    if (metric.name === "heart_rate") {
      for (const point of metric.data) {
        if (!isValidHaePoint(metric.name, point)) {
          failures.push(failure("INVALID_PAYLOAD", "Pulswert ohne Min, Avg oder Max"));
          continue;
        }
        const row = point as { Avg?: number; Min?: number; Max?: number; date?: string; source?: string };
        try {
          const startAt = haeDateToIso(String(row.date));
          const source = row.source ?? null;
          const avg = toStandardUnit("HEART_RATE", Number(row.Avg), metric.units);
          const min = toStandardUnit("HEART_RATE", Number(row.Min), metric.units);
          const max = toStandardUnit("HEART_RATE", Number(row.Max), metric.units);
          const base = {
            metricType: "HEART_RATE" as const,
            unit: "bpm",
            startAt,
            endAt: null,
            aggregationType: "AVERAGE" as const,
            source,
            deviceName: null,
            sourceTimezone: null,
            sampleCount: null,
          };
          measurements.push(
            { ...base, value: avg.value, externalSampleId: "stat:mean" },
            { ...base, value: min.value, externalSampleId: "stat:min" },
            { ...base, value: max.value, externalSampleId: "stat:max" }
          );
        } catch (error) {
          failures.push(failure("UNIT", error instanceof Error ? error.message : "Puls ungültig"));
        }
      }
      continue;
    }
    if (metric.name === "sleep_analysis") {
      for (const point of metric.data) {
        if (!isValidHaePoint(metric.name, point)) {
          failures.push(failure("INVALID_PAYLOAD", "Schlafpunkt entspricht keiner dokumentierten Form"));
          continue;
        }
        try {
          adaptSleep([point], metric.units, sleep, failures);
        } catch (error) {
          failures.push(failure("TIME", error instanceof Error ? error.message : "Schlaf ungültig"));
        }
      }
      continue;
    }
    const canonical = QTY_METRICS[metric.name as keyof typeof QTY_METRICS];
    if (!canonical) {
      failures.push(failure("UNKNOWN_METRIC", `${metric.name} wird nicht übernommen`));
      continue;
    }
    for (const point of metric.data) {
      if (!isValidHaePoint(metric.name, point)) {
        failures.push(failure("INVALID_PAYLOAD", `${metric.name}: Messpunkt ist unvollständig`));
        continue;
      }
      const row = point as { qty?: number; date?: string; source?: string };
      try {
        const converted = toStandardUnit(canonical, Number(row.qty), metric.units);
        measurements.push({
          metricType: canonical,
          value: converted.value,
          unit: converted.unit,
          startAt: haeDateToIso(String(row.date)),
          endAt: null,
          aggregationType: aggregation,
          source: row.source ?? null,
          deviceName: null,
          externalSampleId: null,
          sourceTimezone: null,
        });
      } catch (error) {
        const code = error instanceof UnitConversionError ? "UNIT" : "TIME";
        failures.push(failure(code, error instanceof Error ? error.message : "Messwert ungültig"));
      }
    }
  }
  return { measurements, sleep, failures };
}

function hoursToSec(hours: number | undefined, units: string): number | null {
  if (hours == null) return null;
  return toStandardUnit("SLEEP_DURATION", hours, units).value;
}

function adaptSleep(
  data: unknown[],
  units: string,
  sleep: ProviderSleep[],
  failures: ProviderFailure[]
) {
  for (const point of data) {
    const row = point as {
      totalSleep?: number;
      asleep?: number;
      core?: number;
      deep?: number;
      rem?: number;
      awake?: number;
      sleepStart?: string;
      sleepEnd?: string;
      qty?: number;
      value?: string;
      start?: string;
      end?: string;
      source?: string;
    };
    if (row.totalSleep != null) {
      if (!row.sleepStart || !row.sleepEnd) {
        failures.push(failure("TIME", "Zusammengefasster Schlaf ohne Beginn und Ende"));
        continue;
      }
      const startAt = haeDateToIso(row.sleepStart);
      const endAt = haeDateToIso(row.sleepEnd);
      const duration = hoursToSec(row.totalSleep, units);
      if (duration == null) {
        failures.push(failure("UNIT", "totalSleep fehlt"));
        continue;
      }
      sleep.push({
        kind: "summary",
        externalId: null,
        startAt,
        endAt,
        durationSec: Math.round(duration),
        awakeSec: hoursToSec(row.awake, units),
        lightSec: hoursToSec(row.core, units),
        deepSec: hoursToSec(row.deep, units),
        remSec: hoursToSec(row.rem, units),
        unspecifiedSec: hoursToSec(row.asleep, units),
        source: row.source ?? null,
        deviceName: null,
        sourceTimezone: null,
      });
      continue;
    }
    if (row.value === "In Bed") {
      failures.push(failure("UNKNOWN_METRIC", "In Bed wird nicht als Schlaf gespeichert"));
      continue;
    }
    if (!row.start || !row.end || row.qty == null || !row.value) {
      failures.push(failure("TIME", "Schlafsegment ohne Intervall"));
      continue;
    }
    const duration = toStandardUnit("SLEEP_DURATION", row.qty, units).value;
    const phase = Math.round(duration);
    sleep.push({
      kind: "segment",
      externalId: null,
      startAt: haeDateToIso(row.start),
      endAt: haeDateToIso(row.end),
      durationSec: phase,
      awakeSec: row.value === "Awake" ? phase : null,
      lightSec: row.value === "Core" ? phase : null,
      deepSec: row.value === "Deep" ? phase : null,
      remSec: row.value === "REM" ? phase : null,
      unspecifiedSec:
        row.value === "Asleep" || row.value === "Unspecified" ? phase : null,
      source: row.source ?? null,
      deviceName: null,
      sourceTimezone: null,
    });
  }
}
