import type { PrismaClient } from "@prisma/client";
import catalog from "@/data/workout-guide-catalog.json";
import { asDifficulty, asEquipment, asMuscleGroup } from "@/lib/exercise-enums";

type CatalogExercise = (typeof catalog)[number];

let seeding: Promise<number> | null = null;

function toRow(ex: CatalogExercise) {
  return {
    slug: ex.slug,
    name: ex.name,
    nameEn: ex.nameEn,
    aliases: ex.aliases,
    externalId: ex.externalId,
    catalogSource: "workout-guide",
    isArchived: false,
    muscleGroup: asMuscleGroup(ex.muscleGroup),
    difficulty: asDifficulty(ex.difficulty),
    description: ex.description,
    instructions: ex.instructions.join("\n"),
    imageUrl: ex.thumb,
    equipment: asEquipment(ex.equipment),
    primaryMuscles: ex.primaryMuscles,
    secondaryMuscles: ex.secondaryMuscles,
    isCompound: ex.isCompound,
  };
}

async function runFastSeed(db: PrismaClient): Promise<number> {
  const existing = await db.exerciseLibrary.count({
    where: { catalogSource: "workout-guide", isArchived: false },
  });
  if (existing >= catalog.length) return existing;

  console.log(`[exercises] Fast-seeding ${catalog.length} workout-guide exercises…`);
  const batchSize = 50;
  for (let i = 0; i < catalog.length; i += batchSize) {
    const batch = catalog.slice(i, i + batchSize);
    await db.exerciseLibrary.createMany({
      data: batch.map(toRow),
      skipDuplicates: true,
    });
  }
  return db.exerciseLibrary.count({ where: { isArchived: false } });
}

export async function ensureExerciseLibrarySeeded(
  db: PrismaClient,
  minCount = 50
): Promise<number> {
  try {
    const visibleGuide = await db.exerciseLibrary.count({
      where: { catalogSource: "workout-guide", isArchived: false },
    });
    if (visibleGuide >= Math.max(minCount, 200)) return visibleGuide;
  } catch {
    const count = await db.exerciseLibrary.count();
    if (count >= minCount) return count;
  }

  if (!seeding) {
    seeding = runFastSeed(db).finally(() => {
      seeding = null;
    });
  }

  return seeding;
}
