import { awardXPForAction } from "@/lib/gamification";
import { prisma } from "@/lib/prisma";
import { updateTrainingStreak } from "@/lib/workout-plans";

/**
 * One open session can complete once. Rewards run only for the winning claim.
 */
export async function finishWorkoutOnce(input: {
  userId: string;
  sessionId: string;
  completedAt: Date;
  durationSec: number;
  caloriesBurned: number | null;
  notes?: string | null;
  name?: string | null;
}) {
  const claimed = await prisma.workoutSession.updateMany({
    where: { id: input.sessionId, userId: input.userId, status: "IN_PROGRESS" },
    data: {
      status: "COMPLETED",
      completedAt: input.completedAt,
      durationSec: input.durationSec,
      caloriesBurned: input.caloriesBurned,
      ...(typeof input.notes === "string" ? { notes: input.notes } : {}),
      ...(input.name ? { name: input.name } : {}),
    },
  });
  if (claimed.count !== 1) return null;
  await awardXPForAction(input.userId, "WORKOUT_COMPLETED");
  await updateTrainingStreak(input.userId);
  return prisma.workoutSession.findFirst({
    where: { id: input.sessionId, userId: input.userId },
    include: { sets: true },
  });
}
