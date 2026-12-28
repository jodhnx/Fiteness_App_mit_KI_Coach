import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification";
import { startOfWeek, endOfWeek } from "date-fns";

export type WeeklyMission = {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
};

const MISSION_POOL: Omit<WeeklyMission, "progress" | "completed">[] = [
  {
    id: "train-3",
    title: "Drei Einheiten",
    description: "Schließe drei Trainingseinheiten ab.",
    target: 3,
    xpReward: 80,
  },
  {
    id: "muscles-2",
    title: "Zwei Muskelgruppen",
    description: "Trainiere mindestens zwei verschiedene Muskelgruppen.",
    target: 2,
    xpReward: 70,
  },
  {
    id: "nutrition-4",
    title: "Vier Ernährungstage",
    description: "Dokumentiere an vier Tagen mindestens ein Lebensmittel.",
    target: 4,
    xpReward: 70,
  },
  {
    id: "cardio-1",
    title: "Eine Ausdauereinheit",
    description: "Schließe eine Cardio-Einheit ab.",
    target: 1,
    xpReward: 60,
  },
  {
    id: "new-exercise",
    title: "Neue Übung",
    description: "Probiere eine Übung, die du diese Woche noch nicht gemacht hast.",
    target: 1,
    xpReward: 60,
  },
  {
    id: "pr-1",
    title: "Persönlicher Rekord",
    description: "Erreiche einen neuen persönlichen Rekord.",
    target: 1,
    xpReward: 90,
  },
];

function isoWeekKey(date = new Date()): string {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  return start.toISOString().slice(0, 10);
}

function rotateMissions(weekKey: string) {
  const seed = weekKey.split("-").reduce((sum, part) => sum + Number(part), 0);
  const picked: typeof MISSION_POOL = [];
  for (let i = 0; i < 3; i++) {
    picked.push(MISSION_POOL[(seed + i * 2) % MISSION_POOL.length]!);
  }
  const unique = new Map(picked.map((item) => [item.id, item]));
  if (unique.size < 3) {
    for (const item of MISSION_POOL) {
      unique.set(item.id, item);
      if (unique.size === 3) break;
    }
  }
  return [...unique.values()];
}

export async function loadWeeklyMissions(userId: string): Promise<WeeklyMission[]> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const weekKey = isoWeekKey(now);
  const selected = rotateMissions(weekKey);

  const [sessions, meals, cardio, records] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId, status: "COMPLETED", completedAt: { gte: weekStart, lte: weekEnd } },
      select: {
        sets: { select: { exerciseName: true, exercise: { select: { muscleGroup: true } } } },
      },
    }),
    prisma.meal.findMany({
      where: { userId, date: { gte: weekStart, lte: weekEnd } },
      select: { date: true, items: { select: { id: true }, take: 1 } },
    }),
    prisma.enduranceActivity.count({
      where: { userId, startedAt: { gte: weekStart, lte: weekEnd } },
    }).catch(() => 0),
    prisma.personalRecord.count({
      where: { userId, achievedAt: { gte: weekStart, lte: weekEnd } },
    }),
  ]);

  const muscles = new Set<string>();
  const exercises = new Set<string>();
  for (const session of sessions) {
    for (const set of session.sets) {
      if (set.exercise?.muscleGroup) muscles.add(set.exercise.muscleGroup);
      if (set.exerciseName) exercises.add(set.exerciseName);
    }
  }
  const nutritionDays = new Set(
    meals.filter((meal) => meal.items.length > 0).map((meal) => meal.date.toISOString().slice(0, 10))
  );

  const previousExercises = await prisma.workoutSet.findMany({
    where: {
      session: { userId, status: "COMPLETED", completedAt: { lt: weekStart } },
    },
    select: { exerciseName: true },
    distinct: ["exerciseName"],
    take: 400,
  });
  const known = new Set(previousExercises.map((row) => row.exerciseName));
  const triedNew = [...exercises].some((name) => !known.has(name));

  const progressById: Record<string, number> = {
    "train-3": sessions.length,
    "muscles-2": muscles.size,
    "nutrition-4": nutritionDays.size,
    "cardio-1": cardio,
    "new-exercise": triedNew ? 1 : 0,
    "pr-1": records > 0 ? 1 : 0,
  };

  const missions = selected.map((item) => {
    const progress = Math.min(item.target, progressById[item.id] ?? 0);
    return { ...item, progress, completed: progress >= item.target };
  });

  for (const mission of missions) {
    if (!mission.completed) continue;
    const reason = `weekly-mission:${weekKey}:${mission.id}`;
    const existing = await prisma.xPTransaction.findFirst({
      where: { userId, reason },
      select: { id: true },
    });
    if (!existing) {
      await awardXP(userId, mission.xpReward, reason);
    }
  }

  return missions;
}
