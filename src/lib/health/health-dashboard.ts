import { prisma } from "@/lib/prisma";
import { findProfileByUserId } from "@/lib/profile-db";
import { subDays } from "date-fns";
import { calendarDayInTimeZone, dayKeyUtc } from "@/lib/wearables/time";
import { loadHealthDashboard } from "@/lib/activity-health";
import { loadNutritionDashboard } from "@/lib/nutrition-service";
import { calculateBMI } from "@/lib/profile-calculations";

export type ExtendedHealthDashboard = {
  today: {
    steps: number;
    stepGoal: number;
    sleepHours: number | null;
    sleepQuality: string | null;
    restingHeartRate: number | null;
    avgHeartRate: number | null;
    maxHeartRate: number | null;
    caloriesBurned: number;
    activeCalories: number | null;
    activeMinutes: number;
    activeMinuteGoal: number;
    distanceM: number;
    floorsClimbed: number | null;
    bloodOxygen: number | null;
    recoveryScore: number | null;
    trainingReadiness: number | null;
    waterMl: number;
    waterGoalMl: number;
    weightKg: number | null;
    bmi: number | null;
    restingEnergy: number | null;
    hrvSdnn: number | null;
    hrvRmssd: number | null;
    respiratoryRate: number | null;
    vo2Max: number | null;
    bodyFatPct: number | null;
  };
  diagnostics: {
    connected: boolean;
    lastSyncAt: string | null;
    receivedTypes: string[];
    storedCount: number;
    skipped: { invalid: number; duplicates: number; reason: string | null } | null;
    source: string | null;
    lastMeasurementAt: string | null;
  } | null;
  connections: {
    provider: string;
    name: string;
    isActive: boolean;
    lastSyncAt: string | null;
    lastSyncError: string | null;
  }[];
  lastSyncAt: string | null;
  rings: {
    move: { value: number; goal: number; pct: number };
    exercise: { value: number; goal: number; pct: number };
    steps: { value: number; goal: number; pct: number };
  };
  sleepLastNight: {
    hours: number | null;
    deepHours: number | null;
    remHours: number | null;
    lightHours: number | null;
    bedtime: string | null;
    wakeTime: string | null;
    quality: string | null;
  };
  heartRate: {
    resting: number | null;
    avg: number | null;
    max: number | null;
  };
  regeneration: {
    score: number | null;
    label: string;
    trainingReadiness: number | null;
    readinessLabel: string;
  };
};

function readinessLabel(score: number | null): string {
  if (score == null) return "—";
  if (score >= 80) return "Hoch";
  if (score >= 55) return "Mittel";
  return "Niedrig";
}

function recoveryLabel(score: number | null): string {
  if (score == null) return "—";
  if (score >= 70) return "Gut erholt";
  if (score >= 40) return "Teilweise erholt";
  return "Erholung empfohlen";
}

function computeRecoveryScore(metric: {
  sleepHours: number | null;
  restingHeartRate: number | null;
  sleepQuality: string | null;
} | null): number | null {
  if (!metric) return null;
  if (metric.sleepHours == null && metric.restingHeartRate == null) return null;
  let score = 50;
  if (metric.sleepHours != null) {
    if (metric.sleepHours >= 7.5) score += 25;
    else if (metric.sleepHours >= 6) score += 10;
    else score -= 15;
  }
  if (metric.restingHeartRate != null) {
    if (metric.restingHeartRate <= 60) score += 15;
    else if (metric.restingHeartRate <= 70) score += 5;
    else if (metric.restingHeartRate > 80) score -= 10;
  }
  if (metric.sleepQuality === "good" || metric.sleepQuality === "excellent") score += 10;
  return Math.max(0, Math.min(100, score));
}

function computeTrainingReadiness(
  recoveryScore: number | null,
  sleepHours: number | null
): number | null {
  if (recoveryScore == null && sleepHours == null) return null;
  if (recoveryScore == null) return null;
  let score = recoveryScore;
  if (sleepHours != null && sleepHours < 5) score = Math.min(score, 35);
  if (sleepHours != null && sleepHours >= 8) score = Math.min(100, score + 10);
  return Math.max(0, Math.min(100, score));
}

export async function loadExtendedHealthDashboard(
  userId: string
): Promise<ExtendedHealthDashboard> {
  const today = dayKeyUtc(calendarDayInTimeZone(new Date(), "Europe/Vienna"));
  const yesterday = subDays(today, 1);
  const { rollupWearableDay } = await import("@/lib/wearables/rollup-daily");
  const { loadWearableImportDiagnostics } = await import("@/lib/wearables/day-snapshot");
  const wearable = await rollupWearableDay(userId).catch(() => null);
  const diagnostics = await loadWearableImportDiagnostics(userId).catch(() => null);

  const [base, nutrition, profile, connections, todayMetric, sleepMetric] =
    await Promise.all([
      loadHealthDashboard(userId).catch(() => null),
      loadNutritionDashboard(userId, today).catch(() => null),
      findProfileByUserId(userId),
      prisma.wearableConnection.findMany({ where: { userId } }).catch(() => []),
      prisma.dailyHealthMetric
        .findUnique({ where: { userId_date: { userId, date: today } } })
        .catch(() => null),
      prisma.dailyHealthMetric
        .findUnique({ where: { userId_date: { userId, date: yesterday } } })
        .catch(() => null),
    ]);

  const sleepHours = wearable?.sleepHours ?? (sleepMetric?.sleepHours != null ? sleepMetric.sleepHours : todayMetric?.sleepHours) ?? null;
  const restingHeartRate =
    wearable?.metrics.RESTING_HEART_RATE.value != null
      ? Math.round(wearable.metrics.RESTING_HEART_RATE.value)
      : todayMetric?.restingHeartRate ?? null;
  const sleepSource = sleepMetric?.sleepHours != null ? sleepMetric : todayMetric;
  const recoveryScore = computeRecoveryScore({
    sleepHours,
    restingHeartRate,
    sleepQuality: sleepSource?.sleepQuality ?? null,
  });

  const trainingReadiness =
    todayMetric?.trainingReadiness ??
    computeTrainingReadiness(recoveryScore, sleepSource?.sleepHours ?? null);

  const weightKg = profile?.weightKg ?? null;
  const bmi =
    profile?.bmi ??
    (weightKg && profile?.heightCm
      ? calculateBMI(weightKg, profile.heightCm)
      : null);

  const lastSync = connections
    .filter((c) => c.lastSyncAt)
    .sort((a, b) => (b.lastSyncAt?.getTime() ?? 0) - (a.lastSyncAt?.getTime() ?? 0))[0]
    ?.lastSyncAt;

  const { getProviderMeta } = await import("@/lib/health/providers/registry");

  return {
    today: {
      steps:
        wearable?.metrics.STEPS.value != null
          ? Math.round(wearable.metrics.STEPS.value)
          : todayMetric?.steps ?? 0,
      stepGoal: base?.today.stepGoal ?? 10000,
      sleepHours,
      sleepQuality: sleepSource?.sleepQuality ?? null,
      restingHeartRate,
      avgHeartRate:
        wearable?.metrics.HEART_RATE.value != null
          ? Math.round(wearable.metrics.HEART_RATE.value)
          : todayMetric?.avgHeartRate ?? null,
      maxHeartRate: todayMetric?.maxHeartRate ?? null,
      caloriesBurned:
        wearable?.metrics.ACTIVE_ENERGY.value != null
          ? Math.round(wearable.metrics.ACTIVE_ENERGY.value)
          : base?.today.caloriesBurned ?? todayMetric?.caloriesBurned ?? 0,
      activeCalories:
        wearable?.metrics.ACTIVE_ENERGY.value != null
          ? Math.round(wearable.metrics.ACTIVE_ENERGY.value)
          : todayMetric?.activeCalories ?? null,
      activeMinutes:
        wearable?.metrics.EXERCISE_DURATION.value != null
          ? Math.round(wearable.metrics.EXERCISE_DURATION.value / 60)
          : base?.today.activeMinutes ?? todayMetric?.activeMinutes ?? 0,
      activeMinuteGoal: base?.goals.activeMinuteGoal ?? 30,
      distanceM:
        wearable?.metrics.DISTANCE.value ?? base?.today.distanceM ?? todayMetric?.distanceM ?? 0,
      floorsClimbed:
        wearable?.metrics.FLOORS_CLIMBED.value != null
          ? Math.round(wearable.metrics.FLOORS_CLIMBED.value)
          : todayMetric?.floorsClimbed ?? null,
      bloodOxygen: wearable?.metrics.BLOOD_OXYGEN.value ?? todayMetric?.bloodOxygen ?? null,
      recoveryScore,
      trainingReadiness,
      waterMl: nutrition?.water.consumedMl ?? 0,
      waterGoalMl: nutrition?.water.targetMl ?? 2500,
      weightKg: wearable?.metrics.BODY_WEIGHT.value ?? weightKg,
      bmi,
      restingEnergy: wearable?.metrics.RESTING_ENERGY.value ?? null,
      hrvSdnn: wearable?.metrics.HRV_SDNN.value ?? null,
      hrvRmssd: wearable?.metrics.HRV_RMSSD.value ?? null,
      respiratoryRate: wearable?.metrics.RESPIRATORY_RATE.value ?? null,
      vo2Max: wearable?.metrics.VO2_MAX.value ?? null,
      bodyFatPct: wearable?.metrics.BODY_FAT_PERCENTAGE.value ?? null,
    },
    diagnostics,
    connections: connections.map((c) => ({
      provider: c.provider,
      name: getProviderMeta(c.provider)?.name ?? c.provider,
      isActive: c.status === "CONNECTED" || (c.isActive && c.status !== "DISCONNECTED"),
      lastSyncAt: c.lastSyncAt?.toISOString() ?? null,
      lastSyncError: c.lastSyncError ?? null,
    })),
    lastSyncAt: lastSync?.toISOString() ?? null,
    rings: base?.rings ?? {
      move: { value: 0, goal: 500, pct: 0 },
      exercise: { value: 0, goal: 30, pct: 0 },
      steps: { value: 0, goal: 10000, pct: 0 },
    },
    sleepLastNight: {
      hours: sleepHours,
      deepHours: wearable?.sleepDeepHours ?? sleepSource?.sleepDeepHours ?? null,
      remHours: wearable?.sleepRemHours ?? sleepSource?.sleepRemHours ?? null,
      lightHours: wearable?.sleepLightHours ?? sleepSource?.sleepLightHours ?? null,
      bedtime: sleepSource?.sleepBedtime?.toISOString() ?? null,
      wakeTime: sleepSource?.sleepWakeTime?.toISOString() ?? null,
      quality: sleepSource?.sleepQuality ?? null,
    },
    heartRate: {
      resting: restingHeartRate,
      avg:
        wearable?.metrics.HEART_RATE.value != null
          ? Math.round(wearable.metrics.HEART_RATE.value)
          : todayMetric?.avgHeartRate ?? null,
      max: todayMetric?.maxHeartRate ?? null,
    },
    regeneration: {
      score: recoveryScore,
      label: recoveryLabel(recoveryScore),
      trainingReadiness,
      readinessLabel: readinessLabel(trainingReadiness),
    },
  };
}

export function buildCoachHealthInsights(dashboard: ExtendedHealthDashboard): string[] {
  const tips: string[] = [];
  const { today, sleepLastNight, regeneration } = dashboard;

  if (sleepLastNight.hours != null && sleepLastNight.hours < 6) {
    tips.push(
      `Du hast nur ${sleepLastNight.hours.toFixed(1)} Stunden geschlafen. Heute wäre ein leichteres Training sinnvoll.`
    );
  }

  if (today.steps >= today.stepGoal) {
    tips.push("Du hast dein Schrittziel bereits erreicht.");
  } else if (today.stepGoal > 0) {
    const remaining = today.stepGoal - today.steps;
    tips.push(`Noch ${remaining.toLocaleString("de-DE")} Schritte bis zum Tagesziel.`);
  }

  if (today.restingHeartRate != null && today.restingHeartRate > 75) {
    tips.push(
      "Dein Ruhepuls ist heute erhöht. Plane gegebenenfalls mehr Erholung ein."
    );
  }

  if (regeneration.trainingReadiness != null && regeneration.trainingReadiness >= 75) {
    tips.push("Deine Regeneration ist hoch – ein intensives Training ist möglich.");
  } else if (
    regeneration.trainingReadiness != null &&
    regeneration.trainingReadiness < 45
  ) {
    tips.push("Deine Trainingsbereitschaft ist niedrig – leichte Aktivität oder Ruhe empfohlen.");
  }

  if (today.bloodOxygen != null && today.bloodOxygen < 94) {
    tips.push("SpO₂ ist unter dem üblichen Bereich – bei Beschwerden ärztlichen Rat einholen.");
  }

  return tips;
}
