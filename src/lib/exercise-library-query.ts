import type { Prisma } from "@prisma/client";

/** Visible standard catalog plus user-created exercises. Archived history rows stay hidden. */
export const VISIBLE_EXERCISE_WHERE: Prisma.ExerciseLibraryWhereInput = {
  isArchived: false,
};

export function withVisibleExercises(
  where: Prisma.ExerciseLibraryWhereInput = {}
): Prisma.ExerciseLibraryWhereInput {
  return { AND: [VISIBLE_EXERCISE_WHERE, where] };
}
