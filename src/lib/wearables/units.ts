import { STANDARD_UNIT, type WearableMetric } from "@/lib/wearables/constants";

export class UnitConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnitConversionError";
  }
}

const KM_TO_M = 1000;
const MILE_TO_M = 1609.344;
const KJ_TO_KCAL = 1 / 4.184;
const LB_TO_KG = 0.45359237;

function assertFiniteNonNegative(value: number, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new UnitConversionError(`${label}: Zahl ist ungültig`);
  }
  if (value < 0) {
    throw new UnitConversionError(`${label}: negativer Wert nicht erlaubt`);
  }
  return value;
}

function normUnit(unit: string): string {
  return unit.trim().toLowerCase().replace(/\s+/g, "");
}

/**
 * Convert a raw quantity into the canonical unit for `metric`.
 * Unknown units throw. HRV_SDNN and HRV_RMSSD are not interchangeable.
 */
export function toStandardUnit(
  metric: WearableMetric,
  value: number,
  unit: string
): { value: number; unit: string } {
  const n = assertFiniteNonNegative(value, metric);
  const u = normUnit(unit);
  const target = STANDARD_UNIT[metric];

  if (u === target || u === canonicalAlias(target)) {
    return { value: n, unit: target };
  }

  switch (metric) {
    case "DISTANCE":
      return { value: convertDistanceToMeters(n, u), unit: "m" };
    case "SLEEP_DURATION":
    case "EXERCISE_DURATION":
      return { value: convertDurationToSeconds(n, u), unit: "s" };
    case "ACTIVE_ENERGY":
    case "RESTING_ENERGY":
      return { value: convertEnergyToKcal(n, u), unit: "kcal" };
    case "BODY_WEIGHT":
      return { value: convertMassToKg(n, u), unit: "kg" };
    case "BLOOD_OXYGEN":
    case "BODY_FAT_PERCENTAGE":
      return { value: convertPercent(n, u), unit: "%" };
    case "HEART_RATE":
    case "RESTING_HEART_RATE":
      if (u === "bpm" || u === "count/min") return { value: n, unit: "bpm" };
      throw new UnitConversionError(`${metric}: Einheit „${unit}“ ist nicht bpm`);
    case "RESPIRATORY_RATE":
      if (u === "count/min") return { value: n, unit: "breaths/min" };
      throw new UnitConversionError(`${metric}: Einheit „${unit}“ ist nicht Atemzüge pro Minute`);
    case "VO2_MAX":
      if (u === "ml/(kg·min)" || u === "ml/min·kg" || u === "ml/kg·min") {
        return { value: n, unit: "ml/kg/min" };
      }
      throw new UnitConversionError(`${metric}: Einheit „${unit}“ unbekannt`);
    default:
      throw new UnitConversionError(
        `${metric}: Einheit „${unit}“ wird nicht in ${target} umgerechnet`
      );
  }
}

function canonicalAlias(unit: string): string {
  if (unit === "count") return "count";
  if (unit === "bpm") return "bpm";
  if (unit === "ms") return "ms";
  if (unit === "breaths/min") return "breaths/min";
  if (unit === "ml/kg/min") return "ml/kg/min";
  return unit;
}

function convertDistanceToMeters(value: number, unit: string): number {
  switch (unit) {
    case "m":
    case "meter":
    case "meters":
      return value;
    case "km":
    case "kilometer":
    case "kilometers":
      return value * KM_TO_M;
    case "mi":
    case "mile":
    case "miles":
      return value * MILE_TO_M;
    case "cm":
    case "centimeter":
      return value / 100;
    default:
      throw new UnitConversionError(`Distanz-Einheit „${unit}“ unbekannt`);
  }
}

function convertDurationToSeconds(value: number, unit: string): number {
  switch (unit) {
    case "s":
    case "sec":
    case "second":
    case "seconds":
      return value;
    case "min":
    case "minute":
    case "minutes":
      return value * 60;
    case "h":
    case "hr":
    case "hour":
    case "hours":
      return value * 3600;
    default:
      throw new UnitConversionError(`Dauer-Einheit „${unit}“ unbekannt`);
  }
}

function convertEnergyToKcal(value: number, unit: string): number {
  switch (unit) {
    case "kcal":
    case "cal":
      return unit === "cal" ? value / 1000 : value;
    case "kj":
    case "kilojoule":
    case "kilojoules":
      return value * KJ_TO_KCAL;
    default:
      throw new UnitConversionError(`Energie-Einheit „${unit}“ unbekannt`);
  }
}

function convertMassToKg(value: number, unit: string): number {
  switch (unit) {
    case "kg":
    case "kilogram":
      return value;
    case "g":
    case "gram":
    case "grams":
      return value / 1000;
    case "lb":
    case "lbs":
    case "pound":
    case "pounds":
      return value * LB_TO_KG;
    default:
      throw new UnitConversionError(`Masse-Einheit „${unit}“ unbekannt`);
  }
}

function convertPercent(value: number, unit: string): number {
  switch (unit) {
    case "%":
    case "percent":
    case "percentage":
      return value;
    case "ratio":
    case "fraction":
      if (value > 1) {
        throw new UnitConversionError("Verhältnis über 1 ist nicht eindeutig");
      }
      return value * 100;
    default:
      throw new UnitConversionError(`Prozent-Einheit „${unit}“ unbekannt`);
  }
}
