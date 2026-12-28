import { prisma } from "@/lib/prisma";
import { buildGymCheckInStats } from "@/lib/gym-checkin";
import { isWorkingSet, sessionCompletedVolume, sessionDurationSec } from "@/lib/workout-metrics";
import { subDays } from "date-fns";

export type JourneySession = {
  id: string;
  name: string;
  dayName: string | null;
  completedAt: string;
  durationMin: number;
  volumeKg: number;
  exerciseCount: number;
};

export type WorkoutJourney = {
  streak: { currentDays: number; longestDays: number };
  checkIn: Awaited<ReturnType<typeof buildGymCheckInStats>>;
  recentSessions: JourneySession[];
  stats30d: {
    sessions: number;
    totalDurationMin: number;
    avgDurationMin: number;
    totalVolumeKg: number;
    trainingDays: number;
    gymVisits: number;
    volumeChangePct: number | null;
    topMuscles: { name: string; sets: number }[];
    topExercises: { name: string; sets: number }[];
  };
};

export async function buildWorkoutJourney(userId: string): Promise<WorkoutJourney> {
  const since30 = subDays(new Date(), 30);
  const since60 = subDays(new Date(), 60);

  const [sessions30, previous30, recentRaw, streak, checkIn] = await Promise.all([
    prisma.workoutSession.findMany({
      where: {
        userId,
        status: "COMPLETED",
        completedAt: { gte: since30 },
      },
      include: { sets: { include: { exercise: { select: { muscleGroup: true } } } } },
      orderBy: { completedAt: "desc" },
    }),
    prisma.workoutSession.findMany({
      where: {
        userId,
        status: "COMPLETED",
        completedAt: { gte: since60, lt: since30 },
      },
      include: { sets: true },
    }),
    prisma.workoutSession.findMany({
      where: { userId, status: "COMPLETED" },
      include: { sets: true, day: { select: { name: true } } },
      orderBy: { completedAt: "desc" },
      take: 30,
    }),
    prisma.trainingStreak.findUnique({ where: { userId } }),
    buildGymCheckInStats(userId),
  ]);

  let totalDurationMin = 0;
  let totalVolumeKg = 0;
  const trainingDays = new Set<string>();
  const muscleSets = new Map<string, number>();
  const exerciseSets = new Map<string, number>();
  for (const s of sessions30) {
    totalDurationMin += Math.round(
      sessionDurationSec(s.startedAt, s.completedAt) / 60
    );
    totalVolumeKg += sessionCompletedVolume(s.sets);
    if (s.completedAt) trainingDays.add(s.completedAt.toISOString().slice(0, 10));
    for (const set of s.sets) {
      if (!set.completed || !isWorkingSet(set.setKind)) continue;
      const muscle = set.exercise?.muscleGroup ?? "SONSTIGE";
      muscleSets.set(muscle, (muscleSets.get(muscle) ?? 0) + 1);
      exerciseSets.set(set.exerciseName, (exerciseSets.get(set.exerciseName) ?? 0) + 1);
    }
  }
  const previousVolume = previous30.reduce(
    (sum, session) => sum + sessionCompletedVolume(session.sets),
    0
  );
  const top = (map: Map<string, number>) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, sets]) => ({ name, sets }));

  const recentSessions: JourneySession[] = recentRaw.map((s) => {
    const names = new Set(s.sets.map((set) => set.exerciseName));
    const vol = sessionCompletedVolume(s.sets);
    return {
      id: s.id,
      name: s.name,
      dayName: s.day?.name ?? null,
      completedAt: (s.completedAt ?? s.startedAt).toISOString(),
      durationMin: Math.round(sessionDurationSec(s.startedAt, s.completedAt) / 60),
      volumeKg: Math.round(vol),
      exerciseCount: names.size,
    };
  });

  return {
    streak: {
      currentDays: streak?.currentDays ?? checkIn.currentStreak,
      longestDays: streak?.longestDays ?? checkIn.longestStreak,
    },
    checkIn,
    recentSessions,
    stats30d: {
      sessions: sessions30.length,
      totalDurationMin,
      avgDurationMin: sessions30.length ? Math.round(totalDurationMin / sessions30.length) : 0,
      totalVolumeKg: Math.round(totalVolumeKg),
      trainingDays: trainingDays.size,
      gymVisits: checkIn.daysThisMonth,
      volumeChangePct:
        previousVolume > 0
          ? Math.round(((totalVolumeKg - previousVolume) / previousVolume) * 100)
          : null,
      topMuscles: top(muscleSets),
      topExercises: top(exerciseSets),
    },
  };
}
