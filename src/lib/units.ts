export const LB_PER_KG = 2.2046226218;
export const KG_PER_LB = 1 / LB_PER_KG;
export const CM_PER_INCH = 2.54;
export const INCHES_PER_FOOT = 12;
export const KM_PER_MILE = 1.609344;
export const KJ_PER_KCAL = 4.184;
export const G_PER_OZ = 28.349523125;
export const ML_PER_US_FL_OZ = 29.5735295625;

export type UnitSystem = "metric" | "imperial" | "custom";
export type MassUnit = "kg" | "lb";
export type HeightUnit = "cm" | "ft_in";
export type LengthUnit = "cm" | "in";
export type DistanceUnit = "km" | "mi";
export type SpeedUnit = "kmh" | "mph";
export type PaceUnit = "min_km" | "min_mi";
export type FluidUnit = "ml" | "floz";
export type FoodMassUnit = "g" | "oz";
export type EnergyUnit = "kcal" | "kj";
export type AppLocale = "de" | "en";

export type UnitPreferences = {
  system: UnitSystem;
  bodyWeight: MassUnit;
  trainingWeight: MassUnit;
  height: HeightUnit;
  bodyMeasure: LengthUnit;
  distance: DistanceUnit;
  speed: SpeedUnit;
  pace: PaceUnit;
  fluid: FluidUnit;
  foodMass: FoodMassUnit;
  energy: EnergyUnit;
};

export const METRIC_UNITS: UnitPreferences = {
  system: "metric",
  bodyWeight: "kg",
  trainingWeight: "kg",
  height: "cm",
  bodyMeasure: "cm",
  distance: "km",
  speed: "kmh",
  pace: "min_km",
  fluid: "ml",
  foodMass: "g",
  energy: "kcal",
};

export const IMPERIAL_UNITS: UnitPreferences = {
  system: "imperial",
  bodyWeight: "lb",
  trainingWeight: "lb",
  height: "ft_in",
  bodyMeasure: "in",
  distance: "mi",
  speed: "mph",
  pace: "min_mi",
  fluid: "floz",
  foodMass: "oz",
  energy: "kcal",
};

export function normalizeUnitPreferences(raw: unknown): UnitPreferences {
  const input = raw && typeof raw === "object" ? (raw as Partial<UnitPreferences>) : {};
  const system: UnitSystem =
    input.system === "imperial" || input.system === "custom" ? input.system : "metric";
  if (system === "metric") return { ...METRIC_UNITS };
  if (system === "imperial") return { ...IMPERIAL_UNITS };
  return {
    system: "custom",
    bodyWeight: input.bodyWeight === "lb" ? "lb" : "kg",
    trainingWeight: input.trainingWeight === "lb" ? "lb" : "kg",
    height: input.height === "ft_in" ? "ft_in" : "cm",
    bodyMeasure: input.bodyMeasure === "in" ? "in" : "cm",
    distance: input.distance === "mi" ? "mi" : "km",
    speed: input.speed === "mph" ? "mph" : "kmh",
    pace: input.pace === "min_mi" ? "min_mi" : "min_km",
    fluid: input.fluid === "floz" ? "floz" : "ml",
    foodMass: input.foodMass === "oz" ? "oz" : "g",
    energy: input.energy === "kj" ? "kj" : "kcal",
  };
}

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

export function lbToKg(lb: number): number {
  return lb * KG_PER_LB;
}

export function cmToInches(cm: number): number {
  return cm / CM_PER_INCH;
}

export function inchesToCm(inches: number): number {
  return inches * CM_PER_INCH;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cmToInches(cm);
  const feet = Math.floor(totalInches / INCHES_PER_FOOT);
  return { feet, inches: totalInches - feet * INCHES_PER_FOOT };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return inchesToCm(feet * INCHES_PER_FOOT + inches);
}

export function kmToMiles(km: number): number {
  return km / KM_PER_MILE;
}

export function milesToKm(mi: number): number {
  return mi * KM_PER_MILE;
}

export function kcalToKj(kcal: number): number {
  return kcal * KJ_PER_KCAL;
}

export function kjToKcal(kj: number): number {
  return kj / KJ_PER_KCAL;
}

export function gToOz(g: number): number {
  return g / G_PER_OZ;
}

export function ozToG(oz: number): number {
  return oz * G_PER_OZ;
}

export function mlToFlOz(ml: number): number {
  return ml / ML_PER_US_FL_OZ;
}

export function flOzToMl(flOz: number): number {
  return flOz * ML_PER_US_FL_OZ;
}

export function kmhToMph(kmh: number): number {
  return kmh / KM_PER_MILE;
}

export function mphToKmh(mph: number): number {
  return mph * KM_PER_MILE;
}

export function paceMinPerKmToMinPerMi(minPerKm: number): number {
  return minPerKm * KM_PER_MILE;
}

export function paceMinPerMiToMinPerKm(minPerMi: number): number {
  return minPerMi / KM_PER_MILE;
}

export function roundDisplay(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function formatNumber(value: number, locale: AppLocale, digits = 1): string {
  return value.toLocaleString(locale === "de" ? "de-DE" : "en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function displayMass(kg: number, unit: MassUnit, locale: AppLocale, digits = 1): string {
  const value = unit === "lb" ? kgToLb(kg) : kg;
  return `${formatNumber(value, locale, digits)} ${unit}`;
}

export function parseMassToKg(raw: string, unit: MassUnit): number | null {
  const n = Number(raw.trim().replace(",", "."));
  if (!Number.isFinite(n)) return null;
  return unit === "lb" ? lbToKg(n) : n;
}

export function displayHeight(cm: number, unit: HeightUnit, locale: AppLocale): string {
  if (unit === "cm") return `${formatNumber(cm, locale, 1)} cm`;
  const { feet, inches } = cmToFeetInches(cm);
  return `${feet} ft ${formatNumber(inches, locale, 2)} in`;
}

export function displayLength(cm: number, unit: LengthUnit, locale: AppLocale): string {
  const value = unit === "in" ? cmToInches(cm) : cm;
  return `${formatNumber(value, locale, 1)} ${unit}`;
}

export function displayDistance(km: number, unit: DistanceUnit, locale: AppLocale): string {
  const value = unit === "mi" ? kmToMiles(km) : km;
  return `${formatNumber(value, locale, 2)} ${unit}`;
}

export function displaySpeed(kmh: number, unit: SpeedUnit, locale: AppLocale): string {
  const value = unit === "mph" ? kmhToMph(kmh) : kmh;
  return `${formatNumber(value, locale, 1)} ${unit === "mph" ? "mph" : "km/h"}`;
}

export function displayPace(minPerKm: number, unit: PaceUnit, _locale: AppLocale): string {
  const value = unit === "min_mi" ? paceMinPerKmToMinPerMi(minPerKm) : minPerKm;
  const minutes = Math.floor(value);
  const seconds = Math.round((value - minutes) * 60);
  return `${minutes}:${String(seconds).padStart(2, "0")} ${unit === "min_mi" ? "min/mi" : "min/km"}`;
}

export function displayFluid(ml: number, unit: FluidUnit, locale: AppLocale): string {
  if (unit === "floz") return `${formatNumber(mlToFlOz(ml), locale, 1)} fl oz`;
  if (ml >= 1000) return `${formatNumber(ml / 1000, locale, 2)} l`;
  return `${formatNumber(ml, locale, 0)} ml`;
}

export function displayFoodMass(g: number, unit: FoodMassUnit, locale: AppLocale): string {
  const value = unit === "oz" ? gToOz(g) : g;
  return `${formatNumber(value, locale, unit === "oz" ? 2 : 0)} ${unit}`;
}

export function displayEnergy(kcal: number, unit: EnergyUnit, locale: AppLocale): string {
  if (unit === "kj") return `${formatNumber(kcalToKj(kcal), locale, 0)} kJ`;
  return `${formatNumber(kcal, locale, 0)} kcal`;
}

export function displayVolumeKg(kg: number, unit: MassUnit, locale: AppLocale): string {
  return displayMass(kg, unit, locale, 0);
}
