import { prisma } from "@/lib/prisma";
import { dayKeyUtc } from "@/lib/wearables/time";
import {
  loadWearableDaySnapshot,
  type WearableDaySnapshot,
} from "@/lib/wearables/day-snapshot";

function recoveryFromSnapshot(snapshot: WearableDaySnapshot): number | null {
  const sleep = snapshot.sleepHours;
  const resting = snapshot.metrics.RESTING_HEART_RATE.value;
  if (sleep == null && resting == null) return null;
  let score = 50;
  if (sleep != null) {
    if (sleep >= 7.5) score += 25;
    else if (sleep >= 6) score += 10;
    else score -= 15;
  }
  if (resting != null) {
    if (resting <= 60) score += 15;
    else if (resting <= 70) score += 5;
    else if (resting > 80) score -= 10;
  }
  return Math.max(0, Math.min(100, score));
}

export async function rollupWearableDay(
  userId: string,
  snapshot?: WearableDaySnapshot
): Promise<WearableDaySnapshot> {
  const day = snapshot ?? (await loadWearableDaySnapshot(userId));
  const date = dayKeyUtc(day.day);
  const steps = day.metrics.STEPS.value;
  const distance = day.metrics.DISTANCE.value;
  const energy = day.metrics.ACTIVE_ENERGY.value;
  const exerciseSec = day.metrics.EXERCISE_DURATION.value;
  const floors = day.metrics.FLOORS_CLIMBED.value;
  const resting = day.metrics.RESTING_HEART_RATE.value;
  const avgHr = day.metrics.HEART_RATE.value;
  const spo2 = day.metrics.BLOOD_OXYGEN.value;
  const recovery = recoveryFromSnapshot(day);

  const hasAny =
    steps != null ||
    distance != null ||
    energy != null ||
    exerciseSec != null ||
    day.sleepHours != null ||
    resting != null ||
    avgHr != null ||
    spo2 != null ||
    floors != null;
  if (!hasAny) return day;

  await prisma.dailyHealthMetric.upsert({
    where: { userId_date: { userId, date } },
    create: {
      userId,
      date,
      steps: steps != null ? Math.round(steps) : 0,
      distanceM: distance ?? 0,
      caloriesBurned: energy != null ? Math.round(energy) : 0,
      activeCalories: energy != null ? Math.round(energy) : null,
      activeMinutes: exerciseSec != null ? Math.round(exerciseSec / 60) : 0,
      floorsClimbed: floors != null ? Math.round(floors) : null,
      sleepHours: day.sleepHours,
      sleepDeepHours: day.sleepDeepHours,
      sleepRemHours: day.sleepRemHours,
      sleepLightHours: day.sleepLightHours,
      restingHeartRate: resting != null ? Math.round(resting) : null,
      avgHeartRate: avgHr != null ? Math.round(avgHr) : null,
      bloodOxygen: spo2,
      recoveryScore: recovery,
      dataSources: day.sources.join(",") || "HEALTH_AUTO_EXPORT",
    },
    update: {
      ...(steps != null ? { steps: Math.round(steps) } : {}),
      ...(distance != null ? { distanceM: distance } : {}),
      ...(energy != null
        ? { caloriesBurned: Math.round(energy), activeCalories: Math.round(energy) }
        : {}),
      ...(exerciseSec != null ? { activeMinutes: Math.round(exerciseSec / 60) } : {}),
      ...(floors != null ? { floorsClimbed: Math.round(floors) } : {}),
      ...(day.sleepHours != null
        ? {
            sleepHours: day.sleepHours,
            sleepDeepHours: day.sleepDeepHours,
            sleepRemHours: day.sleepRemHours,
            sleepLightHours: day.sleepLightHours,
          }
        : {}),
      ...(resting != null ? { restingHeartRate: Math.round(resting) } : {}),
      ...(avgHr != null ? { avgHeartRate: Math.round(avgHr) } : {}),
      ...(spo2 != null ? { bloodOxygen: spo2 } : {}),
      ...(recovery != null ? { recoveryScore: recovery } : {}),
      dataSources: day.sources.join(",") || "HEALTH_AUTO_EXPORT",
    },
  });

  return day;
}
