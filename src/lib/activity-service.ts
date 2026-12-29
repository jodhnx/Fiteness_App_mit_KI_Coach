import { prisma } from "@/lib/prisma";
import { mergeActivityIntoTodayHealth } from "@/lib/activity-health";
import type { EnduranceActivityType } from "@prisma/client";
import { startOfWeek } from "date-fns";
import { computeAvgSpeedKmh } from "@/lib/cardio-pace";
import {
  allowedWorkoutConnectionIds,
  isVisibleEnduranceActivity,
} from "@/lib/wearables/workout-visibility";

export type ActivityInput = {
  type: EnduranceActivityType;
  durationSec: number;
  distanceM?: number;
  caloriesBurned?: number;
  avgSpeedKmh?: number;
  elevationM?: number;
  notes?: string;
  startedAt?: Date;
};

export { computeAvgSpeedKmh, formatCardioPace } from "@/lib/cardio-pace";

async function activitiesAvailable(): Promise<boolean> {
  try {
    // Full row on purpose — an id-only probe would miss missing columns.
    await prisma.enduranceActivity.findFirst();
    return true;
  } catch {
    return false;
  }
}

export async function createActivity(userId: string, input: ActivityInput) {
  if (!(await activitiesAvailable())) {
    throw new Error(
      "Aktivitäten sind vorübergehend nicht verfügbar."
    );
  }
  const avgSpeedKmh =
    input.avgSpeedKmh ??
    computeAvgSpeedKmh(input.distanceM, input.durationSec) ??
    undefined;

  const activity = await prisma.enduranceActivity.create({
    data: {
      userId,
      type: input.type,
      durationSec: input.durationSec,
      distanceM: input.distanceM,
      caloriesBurned: input.caloriesBurned,
      avgSpeedKmh,
      elevationM: input.elevationM,
      notes: input.notes,
      startedAt: input.startedAt ?? new Date(),
    },
  });
  await mergeActivityIntoTodayHealth(userId, activity).catch(() => {});
  return activity;
}

export async function listActivities(userId: string, limit = 30) {
  if (!(await activitiesAvailable())) return [];
  const [rows, allowed] = await Promise.all([
    prisma.enduranceActivity.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: limit,
    }),
    allowedWorkoutConnectionIds(userId),
  ]);
  return rows.filter((row) => isVisibleEnduranceActivity(row, allowed));
}

export async function listActivitiesInRange(
  userId: string,
  from: Date,
  to: Date
) {
  if (!(await activitiesAvailable())) return [];
  const [rows, allowed] = await Promise.all([
    prisma.enduranceActivity.findMany({
      where: { userId, startedAt: { gte: from, lte: to } },
      orderBy: { startedAt: "asc" },
      take: 40,
    }),
    allowedWorkoutConnectionIds(userId),
  ]);
  return rows.filter((row) => isVisibleEnduranceActivity(row, allowed));
}

export async function getActivityWeekSummary(userId: string) {
  if (!(await activitiesAvailable())) {
    return { count: 0, totalDurationSec: 0, totalDistanceM: 0, totalCalories: 0 };
  }
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const allowed = await allowedWorkoutConnectionIds(userId);
  const activities = (
    await prisma.enduranceActivity.findMany({
      where: { userId, startedAt: { gte: weekStart } },
    })
  ).filter((row) => isVisibleEnduranceActivity(row, allowed));
  const totalDurationSec = activities.reduce((s, a) => s + a.durationSec, 0);
  const totalDistanceM = activities.reduce((s, a) => s + (a.distanceM ?? 0), 0);
  const totalCalories = activities.reduce((s, a) => s + (a.caloriesBurned ?? 0), 0);
  return {
    count: activities.length,
    totalDurationSec,
    totalDistanceM,
    totalCalories,
  };
}

export async function getRecentActivity(userId: string) {
  if (!(await activitiesAvailable())) return null;
  const allowed = await allowedWorkoutConnectionIds(userId);
  const recent = await prisma.enduranceActivity.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    take: 20,
  });
  return recent.find((row) => isVisibleEnduranceActivity(row, allowed)) ?? null;
}
