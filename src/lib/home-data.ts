import { loadNutritionDashboard } from "@/lib/nutrition-service";
import { loadTrainingSnapshot } from "@/lib/training-snapshot";
import { loadNutritionStreak } from "@/lib/nutrition-streak";
import { buildCoachInsightsFromContext } from "@/lib/coach-insights";
import { getActivityWeekSummary, getRecentActivity } from "@/lib/activity-service";
import { loadHealthDashboard } from "@/lib/activity-health";
import { loadExtendedHealthDashboard } from "@/lib/health/health-dashboard";
import { prisma } from "@/lib/prisma";
import {
  createEmptyHomeData,
  normalizeHomeData,
  type HomeDataPayload,
} from "@/lib/home-defaults";
import { nutritionDashboardToHomeMacros } from "@/lib/nutrition-to-home";
import { createEmptyNutritionDashboard } from "@/lib/nutrition-defaults";
import { nutritionDayKey, nutritionDayUtc } from "@/lib/nutrition-day";
import { computeWeightGoalProgress } from "@/lib/smart-goals";
import { buildWeeklyReport } from "@/lib/weekly-report";
import { loadMuscleRecovery } from "@/lib/recovery-service";
import { filterDisplayMuscles } from "@/lib/recovery-shared";
import { loadGamificationHomeCard } from "@/lib/gamification-home";
import { loadChallengesWithProgress } from "@/lib/challenge-progress";
import { buildBodyTransformation } from "@/lib/body-transformation";
import type { GamificationSummary } from "@/lib/gamification";
import { sessionDurationSec, setVolume } from "@/lib/workout-metrics";
import { buildDailyIntelligenceFromContext } from "@/lib/intelligence/build-from-context";
import {
  homePayloadToIntelligenceContext,
} from "@/lib/intelligence/from-home";
import { buildWeeklyIntelligenceFromContext } from "@/lib/intelligence/weekly/build-from-context";
import { loadWeeklyIntelligenceContext } from "@/lib/intelligence/weekly/load-context";
import { detectSessionImprovement } from "@/lib/intelligence/load-context";
import { buildAdaptiveRecommendations } from "@/lib/intelligence/recommendations/build";
import { buildDailyActionPlanFromHome } from "@/lib/intelligence/daily-plan/from-home";

function gamificationToHome(g: GamificationSummary): HomeDataPayload["gamification"] {
  return {
    totalXP: g.totalXP,
    level: g.level.level,
    levelName: g.level.name,
    progressPercent: g.level.progressPercent,
    xpToNext: g.level.xpToNext,
    unlockedCount: g.unlockedCount,
    totalAchievements: g.totalAchievements,
    latestAchievement: g.latestAchievement,
    activeChallenge: g.activeChallenge
      ? {
          title: g.activeChallenge.title,
          progress: g.activeChallenge.progress,
          target: g.activeChallenge.target,
        }
      : null,
  };
}

export type HomeEnrichmentPayload = Pick<
  HomeDataPayload,
  | "activityWeek"
  | "recentActivity"
  | "recovery"
  | "weeklyReport"
  | "weeklyIntelligence"
  | "adaptiveRecommendations"
  | "gamification"
  | "challenges"
  | "bodyTransformation"
  | "recentAchievements"
  | "calorieBurnDetail"
> & {
  healthTodayExtras?: Pick<
    NonNullable<HomeDataPayload["healthToday"]>,
    "sleepHours" | "restingHeartRate" | "recoveryScore" | "trainingReadiness"
  >;
};

/**
 * Background home extras — skips nutrition / training / basic health already
 * loaded by bootstrap (`loadHomeCriticalData`).
 */
export async function loadHomeEnrichment(
  userId: string
): Promise<HomeEnrichmentPayload> {
  // Same calendar key as nutrition/bootstrap — never process-local startOfDay().
  const today = nutritionDayUtc(nutritionDayKey());
  const [
    healthMetric,
    activityWeek,
    recentActivity,
    profile,
    weightStart,
    weeklyReport,
    recovery,
    gamificationRaw,
    challengesRaw,
    weightEntries,
    recentAchievementsRaw,
  ] = await Promise.all([
    prisma.dailyHealthMetric
      .findFirst({
        where: { userId, date: today },
        select: {
          sleepHours: true,
          restingHeartRate: true,
          recoveryScore: true,
          trainingReadiness: true,
        },
      })
      .catch(() => null),
    getActivityWeekSummary(userId).catch(() => createEmptyHomeData().activityWeek),
    getRecentActivity(userId).catch(() => null),
    prisma.profile
      .findUnique({
        where: { userId },
        select: {
          weightKg: true,
          targetWeightKg: true,
          targetWeightDate: true,
          workoutDaysPerWeek: true,
          nutritionGoal: true,
          calorieTarget: true,
          proteinTargetG: true,
        },
      })
      .catch(() => null),
    prisma.progressEntry
      .findFirst({
        where: { userId, weightKg: { not: null } },
        orderBy: { date: "asc" },
        select: { weightKg: true },
      })
      .catch(() => null),
    buildWeeklyReport(userId).catch(() => null),
    loadMuscleRecovery(userId).catch(() => null),
    loadGamificationHomeCard(userId).catch(() => null),
    loadChallengesWithProgress(userId, { syncDb: false }).catch(() => []),
    prisma.progressEntry
      .findMany({
        where: { userId, weightKg: { not: null } },
        orderBy: { date: "asc" },
        take: 60,
        select: { date: true, weightKg: true },
      })
      .catch(() => []),
    prisma.userAchievement
      .findMany({
        where: { userId },
        orderBy: { earnedAt: "desc" },
        take: 3,
        include: {
          achievement: { select: { name: true, icon: true, tier: true } },
        },
      })
      .catch(() => []),
  ]);

  const week = {
    count: activityWeek.count,
    totalDurationSec: activityWeek.totalDurationSec ?? 0,
    totalDistanceM: activityWeek.totalDistanceM,
    totalCalories: activityWeek.totalCalories ?? 0,
  };

  const activeChallenges = (challengesRaw ?? [])
    .filter((c) => c.status === "ACTIVE")
    .slice(0, 3)
    .map((c) => ({
      id: c.id,
      title: c.title,
      progress: c.progress,
      target: c.targetDays,
      tier: c.tier,
    }));

  const bodyFull = buildBodyTransformation(
    weightStart?.weightKg ?? null,
    profile?.weightKg ?? null,
    profile?.targetWeightKg ?? null,
    profile?.targetWeightDate ?? null,
    weightEntries.map((e) => ({ date: e.date, weightKg: e.weightKg }))
  );

  const weeklyIntelligence = weeklyReport
    ? buildWeeklyIntelligenceFromContext(
        await loadWeeklyIntelligenceContext(userId, {
          weeklyReport,
          plannedWorkoutsPerWeek: profile?.workoutDaysPerWeek ?? null,
          nutritionGoal: profile?.nutritionGoal ?? null,
          calorieTarget: profile?.calorieTarget ?? null,
          proteinTarget: profile?.proteinTargetG ?? null,
          currentWeightKg: profile?.weightKg ?? null,
        })
      )
    : undefined;

  const adaptiveRecommendations =
    weeklyIntelligence != null
      ? buildAdaptiveRecommendations({
          now: new Date(),
          nutritionGoal: profile?.nutritionGoal ?? null,
          daily: null,
          weekly: weeklyIntelligence,
          proteinTargetG: profile?.proteinTargetG ?? null,
          workoutDaysPerWeek: profile?.workoutDaysPerWeek ?? null,
        })
      : undefined;

  return {
    activityWeek: week,
    recentActivity: recentActivity
      ? {
          type: recentActivity.type,
          startedAt: recentActivity.startedAt.toISOString(),
          durationSec: recentActivity.durationSec,
          distanceM: recentActivity.distanceM,
        }
      : null,
    healthTodayExtras: healthMetric
      ? {
          sleepHours: healthMetric.sleepHours ?? null,
          restingHeartRate: healthMetric.restingHeartRate ?? null,
          recoveryScore: healthMetric.recoveryScore ?? null,
          trainingReadiness: healthMetric.trainingReadiness ?? null,
        }
      : undefined,
    recovery: recovery
      ? {
          highlights: recovery.highlights,
          muscles: filterDisplayMuscles(recovery.muscles),
        }
      : undefined,
    weeklyReport: weeklyReport
      ? {
          weekLabel: weeklyReport.weekLabel,
          workouts: weeklyReport.workouts,
          avgProteinG: weeklyReport.avgProteinG,
          avgCaloriesKcal: weeklyReport.avgCaloriesKcal,
          totalSteps: weeklyReport.totalSteps,
          avgSleepHours: weeklyReport.avgSleepHours,
          weightChangeKg: weeklyReport.weightChangeKg,
          goalReached: weeklyReport.goalReached,
          summaryLine: weeklyReport.summaryLine,
          aiSummary: weeklyReport.aiSummary,
        }
      : undefined,
    weeklyIntelligence,
    adaptiveRecommendations,
    gamification: gamificationRaw ? gamificationToHome(gamificationRaw) : undefined,
    challenges: activeChallenges.length > 0 ? activeChallenges : undefined,
    bodyTransformation: bodyFull
      ? {
          startKg: bodyFull.startKg,
          currentKg: bodyFull.currentKg,
          targetKg: bodyFull.targetKg,
          progressPercent: bodyFull.progressPercent,
        }
      : null,
    recentAchievements: (recentAchievementsRaw ?? []).map((row) => ({
      name: row.achievement.name,
      icon: row.achievement.icon,
      tier: row.achievement.tier,
      earnedAt: row.earnedAt.toISOString(),
    })),
  };
}

/** Single bundled home load — no duplicate DB work inside coach insights. */
export async function loadHomeData(
  userId: string,
  day?: Date
): Promise<HomeDataPayload> {
  try {
    // Prefer explicit day from resolveNutritionDay; fallback to runtime local
    // calendar day as UTC midnight (not date-fns startOfDay — that shifts YMD
    // west of UTC and loads the wrong meal day).
    const today = day ?? nutritionDayUtc(nutritionDayKey());

    const [
      nutrition,
      training,
      health,
      healthEco,
      activityWeek,
      recentActivity,
      user,
      profile,
      trainingStreak,
      nutritionStreakRow,
      lastSessions,
      weightStart,
      weeklyReport,
      recovery,
      gamificationRaw,
      challengesRaw,
      weightEntries,
      recentAchievementsRaw,
      recentPr,
    ] = await Promise.all([
        loadNutritionDashboard(userId, today).catch((e) => {
          console.error("[loadHomeData] nutrition", e);
          return createEmptyNutritionDashboard();
        }),
        loadTrainingSnapshot(userId).catch((e) => {
          console.error("[loadHomeData] training", e);
          return null;
        }),
        loadHealthDashboard(userId).catch(() => null),
        loadExtendedHealthDashboard(userId).catch(() => null),
        getActivityWeekSummary(userId).catch(() => createEmptyHomeData().activityWeek),
        getRecentActivity(userId).catch(() => null),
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
              trainingGoal: true,
              nutritionGoal: true,
              weightKg: true,
              targetWeightKg: true,
              targetWeightDate: true,
              workoutDaysPerWeek: true,
              calorieTarget: true,
              proteinTargetG: true,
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
              completedAt: true,
              name: true,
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
        buildWeeklyReport(userId).catch(() => null),
        loadMuscleRecovery(userId).catch(() => null),
        loadGamificationHomeCard(userId).catch(() => null),
        loadChallengesWithProgress(userId, { syncDb: false }).catch(() => []),
        prisma.progressEntry
          .findMany({
            where: { userId, weightKg: { not: null } },
            orderBy: { date: "asc" },
            take: 120,
            select: { date: true, weightKg: true },
          })
          .catch(() => []),
        prisma.userAchievement
          .findMany({
            where: { userId },
            orderBy: { earnedAt: "desc" },
            take: 3,
            include: {
              achievement: { select: { name: true, icon: true, tier: true } },
            },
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

    const week = {
      count: activityWeek.count,
      totalDurationSec: activityWeek.totalDurationSec ?? 0,
      totalDistanceM: activityWeek.totalDistanceM,
      totalCalories: activityWeek.totalCalories ?? 0,
    };

    const activeChallenges = (challengesRaw ?? [])
      .filter((c) => c.status === "ACTIVE")
      .slice(0, 3)
      .map((c) => ({
        id: c.id,
        title: c.title,
        progress: c.progress,
        target: c.targetDays,
        tier: c.tier,
      }));

    const coach = buildCoachInsightsFromContext({
      nutrition,
      health,
      activityWeek: week,
      profile,
      trainingStreak,
      lastSession,
      recovery,
      weeklyReport: weeklyReport
        ? {
            workouts: weeklyReport.workouts,
            avgProteinG: weeklyReport.avgProteinG,
            weightChangeKg: weeklyReport.weightChangeKg,
            avgSleepHours: weeklyReport.avgSleepHours,
            goalReached: weeklyReport.goalReached,
          }
        : null,
    });

    const weightGoal =
      profile && computeWeightGoalProgress(profile, weightStart?.weightKg ?? null);

    const macroSlice = nutritionDashboardToHomeMacros(nutrition);

    const bodyFull = buildBodyTransformation(
      weightStart?.weightKg ?? null,
      profile?.weightKg ?? training?.weightKg ?? null,
      profile?.targetWeightKg ?? null,
      profile?.targetWeightDate ?? null,
      weightEntries.map((e) => ({ date: e.date, weightKg: e.weightKg }))
    );

    const bodyTransformation = bodyFull
      ? {
          startKg: bodyFull.startKg,
          currentKg: bodyFull.currentKg,
          targetKg: bodyFull.targetKg,
          progressPercent: bodyFull.progressPercent,
        }
      : null;

    const homePayload = normalizeHomeData({
      ...macroSlice,
      nutrition,
      weightKg: training?.weightKg ?? null,
      streak: training?.streak ?? null,
      trainingStreak:
        trainingStreak != null
          ? { currentDays: trainingStreak.currentDays }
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
      coach,
      activityWeek: week,
      userName: user?.name ?? null,
      userImage: user?.image ?? null,
      healthToday: health
        ? {
            steps:
              (healthEco?.today.steps ?? 0) > 0
                ? (healthEco?.today.steps ?? health.today.steps)
                : health.today.steps > 0
                  ? health.today.steps
                  : null,
            stepGoal: health.today.stepGoal,
            activeMinutes:
              (healthEco?.today.activeMinutes ?? 0) > 0
                ? (healthEco?.today.activeMinutes ?? health.today.activeMinutes)
                : health.today.activeMinutes,
            activeMinuteGoal: health.goals.activeMinuteGoal,
            caloriesBurned:
              (healthEco?.today.activeCalories ?? healthEco?.today.caloriesBurned ?? 0) > 0
                ? (healthEco?.today.activeCalories ??
                  healthEco?.today.caloriesBurned ??
                  health.today.caloriesBurned)
                : health.today.caloriesBurned,
            distanceM:
              (healthEco?.today.distanceM ?? 0) > 0
                ? (healthEco?.today.distanceM ?? health.today.distanceM)
                : health.today.distanceM,
            stepStreak: health.stepStreak,
            sleepHours: healthEco?.today.sleepHours ?? null,
            restingHeartRate: healthEco?.today.restingHeartRate ?? null,
            recoveryScore: healthEco?.regeneration.score ?? null,
            trainingReadiness: healthEco?.regeneration.trainingReadiness ?? null,
          }
        : null,
      caloriesBurnedTotal: health?.today?.caloriesBurned ?? 0,
      caloriesBurnGoal: 0,
      calorieBurnDetail: health?.calorieBurn
        ? `BMR ${health.calorieBurn.bmrToday} + Aktivität ${health.calorieBurn.activityCalories} + Schritte ${health.calorieBurn.stepCalories} kcal`
        : null,
      recentActivity: recentActivity
        ? {
            type: recentActivity.type,
            startedAt: recentActivity.startedAt.toISOString(),
            durationSec: recentActivity.durationSec,
            distanceM: recentActivity.distanceM,
          }
        : null,
      weightGoal: weightGoal
        ? {
            currentKg: weightGoal.currentKg,
            targetKg: weightGoal.targetKg,
            percent: weightGoal.percent,
            daysRemaining: weightGoal.daysRemaining,
          }
        : null,
      recovery: recovery
        ? {
            highlights: recovery.highlights,
            muscles: filterDisplayMuscles(recovery.muscles),
          }
        : undefined,
      weeklyReport: weeklyReport
        ? {
            weekLabel: weeklyReport.weekLabel,
            workouts: weeklyReport.workouts,
            avgProteinG: weeklyReport.avgProteinG,
            avgCaloriesKcal: weeklyReport.avgCaloriesKcal,
            totalSteps: weeklyReport.totalSteps,
            avgSleepHours: weeklyReport.avgSleepHours,
            weightChangeKg: weeklyReport.weightChangeKg,
            goalReached: weeklyReport.goalReached,
            summaryLine: weeklyReport.summaryLine,
            aiSummary: weeklyReport.aiSummary,
          }
        : undefined,
      gamification: gamificationRaw ? gamificationToHome(gamificationRaw) : undefined,
      challenges: activeChallenges.length > 0 ? activeChallenges : undefined,
      bodyTransformation,
      recentAchievements: (recentAchievementsRaw ?? []).map((row) => ({
        name: row.achievement.name,
        icon: row.achievement.icon,
        tier: row.achievement.tier,
        earnedAt: row.earnedAt.toISOString(),
      })),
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

    const weightRows = weightEntries
      .filter((e) => e.weightKg != null)
      .map((e) => ({ date: e.date, weightKg: e.weightKg! }));

    const intelligence = buildDailyIntelligenceFromContext({
      ...homePayloadToIntelligenceContext(homePayload, nutrition, weightRows),
      nutritionGoal: profile?.nutritionGoal ?? null,
      targetWeightKg: profile?.targetWeightKg ?? null,
      sleepHours: healthEco?.today.sleepHours ?? null,
      recoveryScore: healthEco?.regeneration.score ?? null,
      workoutsThisWeek: weeklyReport?.workouts ?? week.count,
      recentPr: recentPr
        ? {
            exerciseName: recentPr.exercise.name,
            weightKg: recentPr.weightKg,
            value: recentPr.value,
            achievedAt: recentPr.achievedAt,
          }
        : null,
      sessionImprovement: detectSessionImprovement(lastSession, prevSession),
    });

    const weeklyIntel = weeklyReport
      ? buildWeeklyIntelligenceFromContext(
          await loadWeeklyIntelligenceContext(userId, {
            weeklyReport,
            plannedWorkoutsPerWeek: profile?.workoutDaysPerWeek ?? null,
            nutritionGoal: profile?.nutritionGoal ?? null,
            trainingGoal: profile?.trainingGoal ?? null,
            calorieTarget: profile?.calorieTarget ?? null,
            proteinTarget: profile?.proteinTargetG ?? null,
            currentWeightKg: profile?.weightKg ?? training?.weightKg ?? null,
            trainingStreakDays: trainingStreak?.currentDays ?? 0,
            sessionImprovement: detectSessionImprovement(lastSession, prevSession),
          })
        )
      : null;

    const adaptiveRecommendations = buildAdaptiveRecommendations({
      now: new Date(),
      nutritionGoal: profile?.nutritionGoal ?? null,
      daily: intelligence,
      weekly: weeklyIntel,
      proteinTargetG: profile?.proteinTargetG ?? homePayload.proteinTarget,
      workoutDaysPerWeek: profile?.workoutDaysPerWeek ?? null,
    });

    const withIntel = {
      ...homePayload,
      intelligence,
      weeklyIntelligence: weeklyIntel,
      adaptiveRecommendations,
    };

    const dailyActionPlan = buildDailyActionPlanFromHome(withIntel);

    return {
      ...withIntel,
      dailyActionPlan,
    };
  } catch (e) {
    console.error("[loadHomeData] fatal", e);
    return createEmptyHomeData();
  }
}
