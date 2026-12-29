import { prisma } from "@/lib/prisma";
import { isWorkingSet, setVolume } from "@/lib/workout-metrics";
import { subDays } from "date-fns";
import { calendarDayInTimeZone } from "@/lib/wearables/time";
import {
  fatigueDropPercent,
  loadIntensityLabel,
  MAX_RECOVERY_HOURS,
  MUSCLE_LABELS,
  RECOVERY_HOURS,
  recoverTowardFull,
  recoveryHoursForDrop,
  type MuscleRecovery,
  type RecoverySnapshot,
} from "@/lib/recovery-shared";

export type { MuscleRecovery, RecoverySnapshot } from "@/lib/recovery-shared";
export { MUSCLE_LABELS, getPlanRecoveryMessage } from "@/lib/recovery-shared";

const DASHBOARD_MUSCLES = ["CHEST", "BACK", "LEGS"] as const;

const MUSCLE_ALIASES: Record<string, string> = {
  chest: "CHEST",
  brust: "CHEST",
  pectorals: "CHEST",
  pecs: "CHEST",
  back: "BACK",
  rücken: "BACK",
  rucken: "BACK",
  lats: "BACK",
  shoulders: "SHOULDERS",
  schultern: "SHOULDERS",
  delts: "SHOULDERS",
  neck: "NECK",
  nacken: "NECK",
  trapezius: "NECK",
  trapez: "NECK",
  "oberer trapezius": "NECK",
  "upper traps": "NECK",
  biceps: "BICEPS",
  bizeps: "BICEPS",
  triceps: "TRICEPS",
  trizeps: "TRICEPS",
  legs: "LEGS",
  beine: "LEGS",
  quads: "LEGS",
  quadriceps: "LEGS",
  quadrizeps: "LEGS",
  glutes: "LEGS",
  gesäß: "LEGS",
  gesaess: "LEGS",
  hamstrings: "LEGS",
  beinbeuger: "LEGS",
  latissimus: "BACK",
  "oberer rücken": "BACK",
  "unterer rücken": "BACK",
  "hintere schulter": "SHOULDERS",
  "hintere kette": "LEGS",
  abs: "ABS",
  bauch: "ABS",
  core: "ABS",
  forearms: "FOREARMS",
  unterarme: "FOREARMS",
  calves: "CALVES",
  waden: "CALVES",
  cardio: "CARDIO",
};

function normalizeMuscleKey(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (RECOVERY_HOURS[upper] != null) return upper;
  const mapped = MUSCLE_ALIASES[raw.trim().toLowerCase()];
  return mapped ?? null;
}

function statusFromPercent(p: number): MuscleRecovery["status"] {
  if (p >= 100) return "ready";
  if (p < 50) return "fatigued";
  return "recovering";
}

type MuscleHit = {
  at: Date;
  hardSets: number;
  volume: number;
  intensityFactor: number;
  loadFactor: number; // 1 primary, ~0.5 secondary
  sessionName: string | null;
};

/**
 * Dynamic muscle recovery V2:
 * - Uses primary + secondary muscles from ExerciseLibrary
 * - Stacks multiple sessions (doesn't overwrite Monday with Tuesday)
 * - Hard sets / volume / RPE scale recovery debt
 * - Time recovers toward 100% dynamically (not fixed 24h)
 */
export async function loadMuscleRecovery(userId: string): Promise<RecoverySnapshot> {
  const since = subDays(new Date(), 14);
  const now = new Date();
  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId,
      status: "COMPLETED",
      completedAt: { gte: since },
    },
    include: {
      sets: {
        include: {
          exercise: {
            select: {
              muscleGroup: true,
              primaryMuscles: true,
              secondaryMuscles: true,
            },
          },
        },
      },
    },
    orderBy: { completedAt: "asc" },
  });

  const hitsByMuscle: Record<string, MuscleHit[]> = {};
  const muscleVolume7d: Record<string, number> = {};
  const weekAgo = subDays(now, 7).getTime();

  for (const s of sessions) {
    const completedAt = s.completedAt ?? s.startedAt;
    const perSession: Record<
      string,
      { hardSets: number; volume: number; intensity: number; load: number }
    > = {};

    for (const set of s.sets) {
      if (!set.completed) continue;
      if (!isWorkingSet(set.setKind)) continue;
      const ex = set.exercise;
      const vol = setVolume(set.reps, set.weightKg);
      const intensity =
        set.rpe && set.rpe >= 8 ? 1.25 : set.rpe && set.rpe >= 6.5 ? 1.1 : 1;

      const targets: { muscle: string; load: number }[] = [];
      const primary = normalizeMuscleKey(ex?.muscleGroup ?? null);
      if (primary) targets.push({ muscle: primary, load: 1 });

      for (const p of ex?.primaryMuscles ?? []) {
        const m = normalizeMuscleKey(p);
        if (m && !targets.some((t) => t.muscle === m)) {
          targets.push({ muscle: m, load: 1 });
        }
      }
      for (const sec of ex?.secondaryMuscles ?? []) {
        const m = normalizeMuscleKey(sec);
        if (m && !targets.some((t) => t.muscle === m)) {
          targets.push({ muscle: m, load: 0.5 });
        }
      }

      // Fallback: exercise name heuristics for custom/quick sets without library link
      if (targets.length === 0 && set.exerciseName) {
        const n = set.exerciseName.toLowerCase();
        if (n.includes("curl") || n.includes("bicep") || n.includes("bizeps")) {
          targets.push({ muscle: "BICEPS", load: 1 });
        } else if (n.includes("bench") || n.includes("chest") || n.includes("brust")) {
          targets.push({ muscle: "CHEST", load: 1 });
          targets.push({ muscle: "TRICEPS", load: 0.45 });
          targets.push({ muscle: "SHOULDERS", load: 0.4 });
        } else if (n.includes("squat") || n.includes("leg") || n.includes("bein")) {
          targets.push({ muscle: "LEGS", load: 1 });
        } else if (n.includes("row") || n.includes("pulldown") || n.includes("lat")) {
          targets.push({ muscle: "BACK", load: 1 });
          targets.push({ muscle: "BICEPS", load: 0.45 });
        } else if (n.includes("shoulder") || n.includes("presse") || n.includes("delt")) {
          targets.push({ muscle: "SHOULDERS", load: 1 });
        } else if (n.includes("tricep") || n.includes("trizep") || n.includes("pushdown")) {
          targets.push({ muscle: "TRICEPS", load: 1 });
        } else if (n.includes("shrug") || n.includes("nacken") || n.includes("neck") || n.includes("schulterheben")) {
          targets.push({ muscle: "NECK", load: 1 });
        }
      }

      for (const t of targets) {
        if (!perSession[t.muscle]) {
          perSession[t.muscle] = { hardSets: 0, volume: 0, intensity: 1, load: t.load };
        }
        const row = perSession[t.muscle]!;
        row.hardSets += t.load;
        row.volume += vol * t.load;
        row.intensity = Math.max(row.intensity, intensity);
        row.load = Math.max(row.load, t.load);

        if (completedAt.getTime() >= weekAgo) {
          muscleVolume7d[t.muscle] =
            (muscleVolume7d[t.muscle] ?? 0) + vol * intensity * t.load;
        }
      }
    }

    for (const [mg, stats] of Object.entries(perSession)) {
      if (!hitsByMuscle[mg]) hitsByMuscle[mg] = [];
      hitsByMuscle[mg].push({
        at: completedAt,
        hardSets: stats.hardSets,
        volume: stats.volume,
        intensityFactor: stats.intensity,
        loadFactor: stats.load,
        sessionName: s.name ?? null,
      });
    }
  }

  const computedAt = now.toISOString();

  const muscles: MuscleRecovery[] = Object.keys(RECOVERY_HOURS).map((muscle) => {
    const hits = hitsByMuscle[muscle] ?? [];
    const volume = muscleVolume7d[muscle] ?? 0;

    if (hits.length === 0) {
      return {
        muscle,
        label: MUSCLE_LABELS[muscle] ?? muscle,
        recoveryPercent: 100,
        status: "ready" as const,
        volume7d: Math.round(volume),
        lastTrainedAt: null,
        recoveryHoursRequired: 0,
        setsLastSession: 0,
        computedAt,
        hoursToFull: 0,
        workingSetsToday: 0,
        workingSetsWeek: 0,
        workingSets7d: 0,
        loadPoints7d: 0,
      };
    }

    let percent = 100;
    let lastAt: Date | null = null;
    let lastHardSets = 0;
    let lastDrop = 0;
    let lastWindowH = 0;
    let lastSessionName: string | null = null;

    for (const hit of hits) {
      if (lastAt) {
        const gapH = (hit.at.getTime() - lastAt.getTime()) / 3_600_000;
        percent = recoverTowardFull(percent, gapH, gapH, lastWindowH || MAX_RECOVERY_HOURS);
      }

      const drop = fatigueDropPercent(hit.hardSets, hit.loadFactor) * hit.intensityFactor;
      percent = Math.max(15, percent - drop);
      lastAt = hit.at;
      lastHardSets = Math.round(hit.hardSets);
      lastDrop = drop;
      lastWindowH = recoveryHoursForDrop(drop);
      lastSessionName = hit.sessionName;
    }

    if (lastAt) {
      const sinceH = (now.getTime() - lastAt.getTime()) / 3_600_000;
      percent = recoverTowardFull(percent, sinceH, sinceH, lastWindowH || MAX_RECOVERY_HOURS);
    }

    const recoveryPercent = Math.min(100, Math.max(0, Math.round(percent)));
    const hoursToFull =
      !lastAt || recoveryPercent >= 100
        ? 0
        : Math.max(
            0,
            Math.round((lastWindowH - (now.getTime() - lastAt.getTime()) / 3_600_000) * 100) / 100
          );
    const todayKey = calendarDayInTimeZone(now, "Europe/Vienna");

    return {
      muscle,
      label: MUSCLE_LABELS[muscle] ?? muscle,
      recoveryPercent,
      status: statusFromPercent(recoveryPercent),
      volume7d: Math.round(volume),
      lastTrainedAt: lastAt?.toISOString() ?? null,
      recoveryHoursRequired: hoursToFull,
      setsLastSession: lastHardSets,
      computedAt,
      hoursToFull,
      workingSetsToday: hits.filter((hit) => calendarDayInTimeZone(hit.at, "Europe/Vienna") === todayKey).reduce((sum, hit) => sum + hit.hardSets, 0),
      workingSetsWeek: hits.filter((hit) => hit.at.getTime() >= weekAgo).reduce((sum, hit) => sum + hit.hardSets, 0),
      workingSets7d: hits.filter((hit) => hit.at.getTime() >= weekAgo).reduce((sum, hit) => sum + hit.hardSets, 0),
      loadPoints7d: Math.round(volume),
      recoveryHoursNeeded: lastWindowH,
      loadLabel: lastAt ? loadIntensityLabel(lastDrop) : undefined,
      lastSessionName,
    };
  });

  const recentSessions = sessions.filter(
    (s) => (s.completedAt ?? s.startedAt).getTime() >= weekAgo
  );
  const avgVolume =
    Object.values(muscleVolume7d).reduce((a, b) => a + b, 0) /
    Math.max(1, Object.keys(muscleVolume7d).length);
  const deloadRecommended = recentSessions.length >= 4 && avgVolume > 50_000;

  const highlights = DASHBOARD_MUSCLES.map((m) => {
    const row = muscles.find((r) => r.muscle === m);
    return {
      label: row?.label ?? MUSCLE_LABELS[m],
      recoveryPercent: row?.recoveryPercent ?? 100,
    };
  });

  const avgRecovery =
    muscles.reduce((s, m) => s + m.recoveryPercent, 0) / Math.max(1, muscles.length);

  return {
    muscles,
    deloadRecommended,
    fatigueScore: deloadRecommended ? 72 : Math.round(100 - avgRecovery),
    highlights,
  };
}
