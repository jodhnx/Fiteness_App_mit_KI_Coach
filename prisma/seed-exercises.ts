import type { PrismaClient } from "@prisma/client";
import catalog from "../src/data/workout-guide-catalog.json";
import { asDifficulty, asEquipment, asMuscleGroup } from "../src/lib/exercise-enums";
import { disconnectSeedPrisma, getSeedPrisma } from "./seed-client";

type CatalogExercise = (typeof catalog)[number];

export async function seedExercises(prismaClient?: PrismaClient) {
  const prisma = prismaClient ?? getSeedPrisma();
  console.log(`Seeding ${catalog.length} workout-guide exercises...`);

  for (const ex of catalog as CatalogExercise[]) {
    await prisma.exerciseLibrary.upsert({
      where: { slug: ex.slug },
      create: {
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
        instructions: [...ex.instructions, "", "Typische Fehler:", ...ex.commonMistakes, "", "Sicherheit:", ...ex.safetyTips].join("\n"),
        imageUrl: ex.thumb,
        equipment: asEquipment(ex.equipment),
        primaryMuscles: ex.primaryMuscles,
        secondaryMuscles: ex.secondaryMuscles,
        isCompound: ex.isCompound,
      },
      update: {
        name: ex.name,
        nameEn: ex.nameEn,
        aliases: ex.aliases,
        externalId: ex.externalId,
        catalogSource: "workout-guide",
        isArchived: false,
        muscleGroup: asMuscleGroup(ex.muscleGroup),
        difficulty: asDifficulty(ex.difficulty),
        description: ex.description,
        instructions: [...ex.instructions, "", "Typische Fehler:", ...ex.commonMistakes, "", "Sicherheit:", ...ex.safetyTips].join("\n"),
        imageUrl: ex.thumb,
        equipment: asEquipment(ex.equipment),
        primaryMuscles: ex.primaryMuscles,
        secondaryMuscles: ex.secondaryMuscles,
        isCompound: ex.isCompound,
      },
    });
  }

  const count = await prisma.exerciseLibrary.count({ where: { isArchived: false } });
  console.log(`Exercise library seeded — ${count} visible rows.`);
}

const isDirectRun =
  typeof require !== "undefined" &&
  typeof require.main !== "undefined" &&
  require.main === module;

if (isDirectRun) {
  seedExercises()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => disconnectSeedPrisma());
}
