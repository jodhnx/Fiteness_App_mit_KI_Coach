import { loadNutritionDashboard } from "@/lib/nutrition-service";
import { loadTrainingSnapshot } from "@/lib/training-snapshot";
import { loadHealthDashboard } from "@/lib/activity-health";
import { prisma } from "@/lib/prisma";
import { subDays } from "date-fns";
import {
  createEmptyHomeData,
  normalizeHomeData,
  type HomeDataPayload,
} from "@/lib/home-defaults";
import { nutritionDashboardToHomeMacros } from "@/lib/nutrition-to-home";
import { createEmptyNutritionDashboard } from "@/lib/nutrition-defaults";
import { nutritionDayKey, nutritionDayUtc } from "@/lib/nutrition-day";
import { computeWeightGoalProgress } from "@/lib/smart-goals";
import { buildHomeCoachFromNutrition } from "@/lib/nutrition-coach";
import { loadNutritionStreak } from "@/lib/nutrition-streak";
import { sessionDurationSec, setVolume } from "@/lib/workout-metrics";
import { buildDailyIntelligenceFromContext } from "@/lib/intelligence/build-from-context";
import { homePayloadToIntelligenceContext } from "@/lib/intelligence/from-home";
import { detectSessionImprovement } from "@/lib/intelligence/load-context";

/**
 * Fast home payload for boot — no weekly reports, gamification, recovery DB,
 * extended health, or heavy chart prep. Keeps initial load under ~2s target.
 */
export async function loadHomeCriticalData(
  userId: string,
  day?: Date,
  range?: { from: Date; to: Date }
): Promise<HomeDataPayload> {
  try {
    const today = day ?? nutritionDayUtc(nutritionDayKey());

    const [
      nutrition,
      training,
      health,
      user,
      profile,
      trainingStreakRow,
      nutritionStreakRow,
      lastSessions,
      weightStart,
      weightEntries14d,
      recentPr,
    ] = await Promise.all([
      loadNutritionDashboard(userId, today, range).catch(() => createEmptyNutritionDashboard()),
      loadTrainingSnapshot(userId).catch(() => null),
      loadHealthDashboard(userId, { boot: true }).catch(() => null),
      prisma.user
        .findUnique({
          where: { id: userId },
          select: { name: true, image: true },
        })
        .catch(() => null),
      prisma.profile
        .findUnique({
          where: { userId },
          select: {
            weightKg: true,
            targetWeightKg: true,
            targetWeightDate: true,
          },
        })
        .catch(() => null),
      prisma.trainingStreak
        .findUnique({ where: { userId }, select: { currentDays: true } })
        .catch(() => null),
      loadNutritionStreak(userId).catch(() => ({
        currentDays: 0,
        longestDays: 0,
        lastTrackedAt: null,
        effectiveDays: 0,
        pendingToday: false,
      })),
      prisma.workoutSession
        .findMany({
          where: { userId, status: "COMPLETED" },
          orderBy: { completedAt: "desc" },
          take: 2,
          select: {
            name: true,
            completedAt: true,
            startedAt: true,
            sets: {
              where: { completed: true },
              select: {
                reps: true,
                weightKg: true,
                exerciseLibraryId: true,
                exercise: { select: { name: true } },
              },
            },
          },
        })
        .catch(() => []),
      prisma.progressEntry
        .findFirst({
          where: { userId, weightKg: { not: null } },
          orderBy: { date: "asc" },
          select: { weightKg: true },
        })
        .catch(() => null),
      prisma.progressEntry
        .findMany({
          where: {
            userId,
            weightKg: { not: null },
            date: { gte: subDays(today, 28) },
          },
          orderBy: { date: "asc" },
          select: { date: true, weightKg: true },
        })
        .catch(() => []),
      prisma.personalRecord
        .findFirst({
          where: { userId },
          orderBy: { achievedAt: "desc" },
          include: { exercise: { select: { name: true } } },
        })
        .catch(() => null),
    ]);

    const lastSession = lastSessions[0] ?? null;
    const prevSession = lastSessions[1] ?? null;

    const macroSlice = nutritionDashboardToHomeMacros(nutrition);
    const weightGoal =
      profile && computeWeightGoalProgress(profile, weightStart?.weightKg ?? null);

    const homeDraft: HomeDataPayload = normalizeHomeData({
      ...macroSlice,
      nutrition,
      weightKg: training?.weightKg ?? profile?.weightKg ?? null,
      streak: training?.streak ?? null,
      trainingStreak:
        trainingStreakRow != null
          ? { currentDays: trainingStreakRow.currentDays }
          : training?.trainingStreak ?? training?.streak ?? null,
      nutritionStreak: {
        currentDays: nutritionStreakRow.effectiveDays,
        longestDays: nutritionStreakRow.longestDays,
        pendingToday: nutritionStreakRow.pendingToday,
        lastTrackedAt: nutritionStreakRow.lastTrackedAt
          ? nutritionStreakRow.lastTrackedAt.toISOString()
          : null,
      },
      activeSession: training?.activeSession ?? null,
      nextWorkout: training?.nextWorkout ?? null,
      coach: buildHomeCoachFromNutrition(nutrition),
      activityWeek: training?.activityWeek ?? createEmptyHomeData().activityWeek,
      userName: user?.name ?? null,
      userImage: user?.image ?? null,
      healthToday: health
        ? {
            steps: health.today.steps > 0 ? health.today.steps : null,
            stepGoal: health.today.stepGoal,
            activeMinutes: health.today.activeMinutes,
            activeMinuteGoal: health.goals.activeMinuteGoal,
            caloriesBurned: health.today.caloriesBurned,
            distanceM: health.today.distanceM,
            stepStreak: health.stepStreak,
            sleepHours: null,
            restingHeartRate: null,
            recoveryScore: null,
            trainingReadiness: null,
          }
        : null,
      caloriesBurnedTotal: health?.today?.caloriesBurned ?? 0,
      weightGoal: weightGoal
        ? {
            currentKg: weightGoal.currentKg,
            targetKg: weightGoal.targetKg,
            percent: weightGoal.percent,
            daysRemaining: weightGoal.daysRemaining,
          }
        : null,
      lastCompletedWorkout: lastSession?.completedAt
        ? {
            name: lastSession.name ?? "Training",
            completedAt: lastSession.completedAt.toISOString(),
            durationSec: sessionDurationSec(
              lastSession.startedAt,
              lastSession.completedAt
            ),
            exerciseCount: new Set(
              lastSession.sets
                .map((s) => s.exerciseLibraryId)
                .filter((id): id is string => Boolean(id))
            ).size,
            volumeKg: Math.round(
              lastSession.sets.reduce(
                (acc, s) => acc + setVolume(s.reps, s.weightKg),
                0
              )
            ),
          }
        : null,
    });

    const weightEntries = weightEntries14d
      .filter((e) => e.weightKg != null)
      .map((e) => ({ date: e.date, weightKg: e.weightKg! }));

    const intelligence = buildDailyIntelligenceFromContext({
      ...homePayloadToIntelligenceContext(homeDraft, nutrition, weightEntries),
      recentPr: recentPr
        ? {
            exerciseName: recentPr.exercise.name,
            weightKg: recentPr.weightKg,
            value: recentPr.value,
            achievedAt: recentPr.achievedAt,
          }
        : null,
      sessionImprovement: detectSessionImprovement(lastSession, prevSession),
      targetWeightKg: profile?.targetWeightKg ?? null,
    });

    return { ...homeDraft, intelligence };
  } catch (e) {
    console.error("[loadHomeCriticalData]", e);
    return createEmptyHomeData();
  }
}
