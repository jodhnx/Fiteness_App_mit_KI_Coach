/** Primary muscle groups shown in UI */
export const DISPLAY_MUSCLE_GROUPS = [
  "CHEST",
  "BACK",
  "SHOULDERS",
  "NECK",
  "BICEPS",
  "TRICEPS",
  "FOREARMS",
  "LEGS",
  "CALVES",
  "ABS",
] as const;

export const MAX_RECOVERY_HOURS = 48;

const RECOVERY_HOURS: Record<string, number> = {
  CHEST: 48,
  BACK: 48,
  SHOULDERS: 48,
  NECK: 48,
  BICEPS: 48,
  TRICEPS: 48,
  LEGS: 48,
  ABS: 48,
  FOREARMS: 48,
  CALVES: 48,
  CARDIO: 48,
};

/** Simplified training estimate: few working sets cause little fatigue. */
export function fatigueDropPercent(hardSets: number, loadFactor: number): number {
  const sets = Math.max(0, hardSets);
  const drop = Math.min(80, 4 + sets * 6);
  return Math.min(80, drop * Math.max(0.35, Math.min(1, loadFactor)));
}

/** Hard sessions may need the full 48h; light sessions recover sooner. */
export function recoveryHoursForDrop(dropPercent: number): number {
  const drop = Math.max(0, dropPercent);
  if (drop <= 0) return 0;
  return Math.min(MAX_RECOVERY_HOURS, Math.max(2, (drop / 80) * MAX_RECOVERY_HOURS));
}

export function loadIntensityLabel(dropPercent: number): "Leicht" | "Moderat" | "Intensiv" | "Sehr intensiv" {
  if (dropPercent < 20) return "Leicht";
  if (dropPercent < 35) return "Moderat";
  if (dropPercent < 55) return "Intensiv";
  return "Sehr intensiv";
}

/** Recover linearly so the muscle is fully ready after its own recovery window. */
export function recoverTowardFull(
  percent: number,
  hoursElapsed: number,
  hoursSinceLastLoad: number,
  recoveryHours = MAX_RECOVERY_HOURS
): number {
  if (percent >= 100) return 100;
  const windowH = Math.min(MAX_RECOVERY_HOURS, Math.max(0.25, recoveryHours));
  if (hoursSinceLastLoad >= windowH) return 100;
  if (hoursElapsed <= 0) return Math.min(100, Math.max(0, percent));
  const remainingWindow = Math.max(0.25, windowH - Math.max(0, hoursSinceLastLoad - hoursElapsed));
  const gain = (100 - percent) * Math.min(1, hoursElapsed / remainingWindow);
  return Math.min(100, Math.max(0, percent + gain));
}

export function remainingRecoveryMs(
  lastTrainedAt: string | null,
  recoveryHoursNeeded: number,
  now = Date.now()
): number {
  if (!lastTrainedAt || recoveryHoursNeeded <= 0) return 0;
  const end = new Date(lastTrainedAt).getTime() + recoveryHoursNeeded * 3_600_000;
  return Math.max(0, end - now);
}

export function formatRemainingRecovery(ms: number): string {
  if (ms <= 0) return "vollständig regeneriert";
  const totalMin = Math.ceil(ms / 60_000);
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  if (hours <= 0) return `${minutes} min`;
  return `${hours} h ${minutes} min`;
}

/**
 * Live % from server snapshot.
 * - recoveryPercent: value at computedAt
 * - hoursToFull: hours from computedAt until 100%
 * Falls back to legacy lastTrainedAt / recoveryHoursRequired linear model.
 */
export function liveRecoveryPercent(
  lastTrainedAt: string | null,
  recoveryHoursRequired: number,
  snapshotPercent?: number,
  computedAt?: string | null
): number {
  if (snapshotPercent != null && snapshotPercent >= 100) return 100;
  if (lastTrainedAt) {
    const hoursSinceLoad = (Date.now() - new Date(lastTrainedAt).getTime()) / 3_600_000;
    if (hoursSinceLoad >= MAX_RECOVERY_HOURS) return 100;
  }
  if (snapshotPercent == null) {
    if (!lastTrainedAt || recoveryHoursRequired <= 0) return 100;
    const hoursSince = (Date.now() - new Date(lastTrainedAt).getTime()) / 3_600_000;
    return Math.min(100, Math.max(0, Math.round((hoursSince / recoveryHoursRequired) * 100)));
  }
  const remainingAtSnapshot = Math.max(0, recoveryHoursRequired);
  if (remainingAtSnapshot <= 0) return Math.min(100, Math.max(0, snapshotPercent));
  const anchor = computedAt ?? lastTrainedAt;
  const hoursSince = anchor ? (Date.now() - new Date(anchor).getTime()) / 3_600_000 : 0;
  if (hoursSince >= remainingAtSnapshot) return 100;
  const gain = (100 - snapshotPercent) * (hoursSince / remainingAtSnapshot);
  return Math.round(Math.min(100, Math.max(0, snapshotPercent + gain)));
}

export function hoursUntilFullyRecovered(
  livePct: number,
  hoursToFull: number,
  snapshotPercent: number,
  computedAt?: string | null
): number | null {
  if (livePct >= 100) return null;
  const elapsedH = computedAt ? (Date.now() - new Date(computedAt).getTime()) / 3_600_000 : 0;
  const remaining = Math.max(0, hoursToFull - elapsedH);
  if (remaining <= 0) return null;
  return remaining;
}

export function filterDisplayMuscles(muscles: MuscleRecovery[]): MuscleRecovery[] {
  return DISPLAY_MUSCLE_GROUPS.map(
    (id) =>
      muscles.find((m) => m.muscle === id) ?? {
        muscle: id,
        label: MUSCLE_LABELS[id] ?? id,
        recoveryPercent: 100,
        status: "ready" as const,
        volume7d: 0,
        lastTrainedAt: null,
        recoveryHoursRequired: RECOVERY_HOURS[id] ?? 48,
        setsLastSession: 0,
        computedAt: new Date().toISOString(),
        hoursToFull: 0,
      }
  );
}

export const MUSCLE_LABELS: Record<string, string> = {
  CHEST: "Brust",
  BACK: "Rücken",
  SHOULDERS: "Schultern",
  NECK: "Nacken",
  BICEPS: "Bizeps",
  TRICEPS: "Trizeps",
  LEGS: "Beine",
  ABS: "Bauch",
  FOREARMS: "Unterarme",
  CALVES: "Waden",
  CARDIO: "Cardio",
};

export type MuscleRecovery = {
  muscle: string;
  label: string;
  recoveryPercent: number;
  status: "ready" | "recovering" | "fatigued";
  volume7d: number;
  lastTrainedAt: string | null;
  /** Hours from computedAt until 100% (legacy name kept for API compat) */
  recoveryHoursRequired: number;
  setsLastSession: number;
  /** When recoveryPercent was computed — for live client ticks */
  computedAt?: string;
  /** Alias of recoveryHoursRequired at snapshot */
  hoursToFull?: number;
  workingSetsToday?: number;
  workingSetsWeek?: number;
  workingSets7d?: number;
  loadPoints7d?: number;
  recoveryHoursNeeded?: number;
  loadLabel?: "Leicht" | "Moderat" | "Intensiv" | "Sehr intensiv";
  lastSessionName?: string | null;
};

export type RecoverySnapshot = {
  muscles: MuscleRecovery[];
  deloadRecommended: boolean;
  fatigueScore: number;
  highlights: { label: string; recoveryPercent: number }[];
};

const PUSH_MUSCLES = new Set(["CHEST", "SHOULDERS", "TRICEPS"]);
const PULL_MUSCLES = new Set(["BACK", "BICEPS"]);
const LEG_MUSCLES = new Set(["LEGS", "CALVES"]);

export function getPlanRecoveryMessage(
  planMuscleGroups: string[],
  recovery: MuscleRecovery[]
): string {
  const inPlan = recovery.filter((r) => planMuscleGroups.includes(r.muscle));
  if (inPlan.length === 0) return "Plan bereit — starte wenn du möchtest.";

  const fatigued = inPlan.filter((r) => r.recoveryPercent < 70);
  if (fatigued.length > 0) {
    return `${fatigued.map((f) => f.label).join(", ")} benötigen noch Erholung.`;
  }

  const pushInPlan = planMuscleGroups.filter((m) => PUSH_MUSCLES.has(m));
  const pullInPlan = planMuscleGroups.filter((m) => PULL_MUSCLES.has(m));
  const legInPlan = planMuscleGroups.filter((m) => LEG_MUSCLES.has(m));

  const avg = (groups: string[]) => {
    const rows = inPlan.filter((r) => groups.includes(r.muscle));
    if (!rows.length) return 0;
    return rows.reduce((s, r) => s + r.recoveryPercent, 0) / rows.length;
  };

  const pushAvg = avg(pushInPlan);
  const pullAvg = avg(pullInPlan);
  const legAvg = avg(legInPlan);

  if (pushAvg >= 85 && pushInPlan.length >= 2) {
    return "Heute sind Push-Übungen optimal.";
  }
  if (pullAvg >= 85 && pullInPlan.length >= 2) {
    return "Heute sind Pull-Übungen optimal.";
  }
  if (legAvg >= 85 && legInPlan.length >= 1) {
    return "Beine sind erholt — Beintraining passt gut.";
  }

  return "Muskeln sind bereit — gutes Timing für diesen Plan.";
}

export { RECOVERY_HOURS };
