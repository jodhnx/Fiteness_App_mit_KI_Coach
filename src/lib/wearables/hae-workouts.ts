import type { EnduranceActivityType } from "@prisma/client";
import { haeDateToIso } from "@/lib/wearables/providers/hae-adapter";

export type ParsedHaeWorkout = {
  externalId: string;
  name: string;
  type: EnduranceActivityType;
  startedAt: string;
  endedAt: string;
  durationSec: number;
  distanceM: number | null;
  caloriesBurned: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  source: string | null;
};

function qty(value: unknown): { qty: number; units: string } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { qty?: unknown; units?: unknown };
  if (typeof row.qty !== "number" || !Number.isFinite(row.qty) || typeof row.units !== "string") return null;
  return { qty: row.qty, units: row.units };
}

function distanceM(value: unknown): number | null {
  const parsed = qty(value);
  if (!parsed) return null;
  const unit = parsed.units.toLowerCase();
  if (unit === "m" || unit === "meter" || unit === "meters") return parsed.qty;
  if (unit === "km") return parsed.qty * 1000;
  if (unit === "mi" || unit === "mile" || unit === "miles") return parsed.qty * 1609.344;
  return null;
}

function activityType(name: string): EnduranceActivityType {
  const key = name.trim().toLowerCase();
  if (key.includes("run")) return "RUNNING";
  if (key.includes("walk")) return "WALKING";
  if (key.includes("cycl") || key.includes("bike")) return "CYCLING";
  if (key.includes("hik")) return "HIKING";
  if (key.includes("swim")) return "SWIMMING";
  if (key.includes("row")) return "ROWING";
  return "OTHER";
}

/** Accepts Health Auto Export workout v2. Missing id is rejected, not guessed. */
export function parseHaeWorkout(raw: unknown): ParsedHaeWorkout | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== "string" || row.id.trim().length < 8) return null;
  if (typeof row.name !== "string" || row.name.trim().length === 0) return null;
  if (typeof row.start !== "string" || typeof row.end !== "string") return null;
  if (typeof row.duration !== "number" || !Number.isFinite(row.duration) || row.duration <= 0) return null;
  let startedAt: string;
  let endedAt: string;
  try {
    startedAt = haeDateToIso(row.start);
    endedAt = haeDateToIso(row.end);
  } catch {
    return null;
  }
  if (new Date(endedAt).getTime() < new Date(startedAt).getTime()) return null;
  if (row.distance != null && distanceM(row.distance) == null) return null;
  const energy = qty(row.activeEnergyBurned) ?? qty(row.activeEnergy);
  const calories =
    energy && energy.units.toLowerCase() === "kcal" ? Math.round(energy.qty) : null;
  const avg = qty(row.avgHeartRate);
  const max = qty(row.maxHeartRate);
  const source =
    row.source && typeof row.source === "object" && typeof (row.source as { name?: unknown }).name === "string"
      ? (row.source as { name: string }).name
      : null;
  return {
    externalId: row.id.trim(),
    name: row.name.trim(),
    type: activityType(row.name),
    startedAt,
    endedAt,
    durationSec: Math.round(row.duration),
    distanceM: distanceM(row.distance),
    caloriesBurned: calories,
    avgHeartRate: avg && avg.units.includes("min") ? Math.round(avg.qty) : null,
    maxHeartRate: max && max.units.includes("min") ? Math.round(max.qty) : null,
    source,
  };
}

export function parseHaeWorkouts(payload: unknown): { workouts: ParsedHaeWorkout[]; invalid: number } {
  if (!payload || typeof payload !== "object") return { workouts: [], invalid: 0 };
  const data = (payload as { data?: { workouts?: unknown } }).data;
  const rows = Array.isArray(data?.workouts) ? data.workouts : [];
  const workouts: ParsedHaeWorkout[] = [];
  let invalid = 0;
  for (const row of rows) {
    const parsed = parseHaeWorkout(row);
    if (!parsed) invalid += 1;
    else workouts.push(parsed);
  }
  return { workouts, invalid };
}
