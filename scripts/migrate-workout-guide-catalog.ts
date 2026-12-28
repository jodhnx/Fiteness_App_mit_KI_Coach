/**
 * Workout Guide catalog migration.
 * Default: dry-run. Write: --apply --local-test
 * Target must be 127.0.0.1:55432/nexform_wearable_test.
 *
 * Rollback concept: restore from tmp/workout-guide-migration-snapshot.json
 * with --rollback --local-test. No deletes, no CASCADE.
 */
export {};

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, type EquipmentType, type ExerciseDifficulty, type MuscleGroup } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import catalog from "../src/data/workout-guide-catalog.json";
import legacy from "../src/data/exercise-legacy-slugs.json";

const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase|amazonaws|pooler/i.test(url)
) {
  console.error("REFUSED");
  process.exit(1);
}

const APPLY = process.argv.includes("--apply") && process.argv.includes("--local-test");
const ROLLBACK = process.argv.includes("--rollback") && process.argv.includes("--local-test");
const snapshotPath = join(process.cwd(), "tmp", "workout-guide-migration-snapshot.json");
const reportPath = join(process.cwd(), "tmp", "workout-guide-matching-report.json");

type CatalogExercise = (typeof catalog)[number];
type Existing = {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  aliases: string[];
  externalId: string | null;
  catalogSource: string;
  isArchived: boolean;
  muscleGroup: MuscleGroup;
  difficulty: ExerciseDifficulty;
  description: string;
  instructions: string;
  imageUrl: string | null;
  equipment: EquipmentType;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  isCompound: boolean;
};

function norm(value: string) {
  return value
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function prismaClient() {
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter });
}

function catalogPayload(ex: CatalogExercise) {
  return {
    slug: ex.slug,
    name: ex.name,
    nameEn: ex.nameEn,
    aliases: ex.aliases,
    externalId: ex.externalId,
    catalogSource: "workout-guide",
    isArchived: false,
    muscleGroup: ex.muscleGroup as MuscleGroup,
    difficulty: ex.difficulty as ExerciseDifficulty,
    description: ex.description,
    instructions: [...ex.instructions, "", "Typische Fehler:", ...ex.commonMistakes, "", "Sicherheit:", ...ex.safetyTips].join("\n"),
    imageUrl: ex.thumb,
    equipment: ex.equipment as EquipmentType,
    primaryMuscles: ex.primaryMuscles,
    secondaryMuscles: ex.secondaryMuscles,
    isCompound: ex.isCompound,
  };
}

async function main() {
  const prisma = prismaClient();
  const existing = (await prisma.exerciseLibrary.findMany()) as Existing[];
  mkdirSync(join(process.cwd(), "tmp"), { recursive: true });

  if (ROLLBACK) {
    if (!existsSync(snapshotPath)) {
      console.error("NO_SNAPSHOT");
      process.exit(1);
    }
    const snapshot = JSON.parse(readFileSync(snapshotPath, "utf8")) as Existing[];
    for (const row of snapshot) {
      await prisma.exerciseLibrary.update({
        where: { id: row.id },
        data: {
          slug: row.slug,
          name: row.name,
          nameEn: row.nameEn,
          aliases: row.aliases,
          externalId: row.externalId,
          catalogSource: row.catalogSource,
          isArchived: row.isArchived,
          muscleGroup: row.muscleGroup,
          difficulty: row.difficulty,
          description: row.description,
          instructions: row.instructions,
          imageUrl: row.imageUrl,
          equipment: row.equipment,
          primaryMuscles: row.primaryMuscles,
          secondaryMuscles: row.secondaryMuscles,
          isCompound: row.isCompound,
        },
      });
    }
    console.log(JSON.stringify({ rolledBack: snapshot.length }));
    await prisma.$disconnect();
    return;
  }

  const bySlug = new Map(existing.map((row) => [row.slug, row]));
  const byExternal = new Map(existing.filter((row) => row.externalId).map((row) => [row.externalId as string, row]));
  const used = new Set<string>();
  const matches: { oldId: string; oldSlug: string; newSlug: string; reason: string }[] = [];
  const unmatchedCatalog: string[] = [];

  for (const ex of catalog as CatalogExercise[]) {
    const already = byExternal.get(ex.externalId) ?? bySlug.get(ex.slug);
    if (already && !used.has(already.id)) {
      used.add(already.id);
      matches.push({ oldId: already.id, oldSlug: already.slug, newSlug: ex.slug, reason: "slug-or-external" });
      continue;
    }

    const legacyHits = Object.entries(legacy as Record<string, string>)
      .filter(([, next]) => next === ex.slug)
      .map(([oldSlug]) => bySlug.get(oldSlug))
      .filter((row): row is Existing => Boolean(row && !used.has(row.id) && !row.slug.startsWith("custom-")));

    if (legacyHits.length === 1) {
      used.add(legacyHits[0].id);
      matches.push({ oldId: legacyHits[0].id, oldSlug: legacyHits[0].slug, newSlug: ex.slug, reason: "legacy-slug" });
      continue;
    }

    const nameHits = existing.filter((row) => {
      if (used.has(row.id) || row.slug.startsWith("custom-")) return false;
      const names = [row.name, row.nameEn ?? "", ...(row.aliases ?? [])].map(norm);
      return names.includes(norm(ex.name)) || names.includes(norm(ex.nameEn));
    });
    if (nameHits.length === 1) {
      used.add(nameHits[0].id);
      matches.push({ oldId: nameHits[0].id, oldSlug: nameHits[0].slug, newSlug: ex.slug, reason: "unique-name" });
      continue;
    }

    unmatchedCatalog.push(ex.slug);
  }

  const archived = existing.filter((row) => !used.has(row.id) && !row.slug.startsWith("custom-"));
  const customKept = existing.filter((row) => row.slug.startsWith("custom-")).length;
  const report = {
    previous: existing.length,
    catalog: catalog.length,
    matched: matches.length,
    created: unmatchedCatalog.length,
    archived: archived.length,
    customKept,
    matches,
    unmatchedCatalog,
    archivedSlugs: archived.map((row) => row.slug),
    apply: APPLY,
  };
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify({
      previous: report.previous,
      catalog: report.catalog,
      matched: report.matched,
      created: report.created,
      archived: report.archived,
      customKept: report.customKept,
      apply: APPLY,
    })
  );

  if (!APPLY) {
    await prisma.$disconnect();
    return;
  }

  writeFileSync(snapshotPath, JSON.stringify(existing, null, 2));

  const matchByNew = new Map(matches.map((row) => [row.newSlug, row]));
  for (const ex of catalog as CatalogExercise[]) {
    const hit = matchByNew.get(ex.slug);
    const data = catalogPayload(ex);
    let exerciseId: string;
    if (hit) {
      const current = existing.find((row) => row.id === hit.oldId);
      const aliases = Array.from(new Set([...(current?.aliases ?? []), hit.oldSlug, ex.slug, ...ex.aliases]));
      if (hit.oldSlug !== ex.slug) {
        const slugTaken = existing.find((row) => row.slug === ex.slug && row.id !== hit.oldId);
        if (slugTaken) {
          await prisma.exerciseLibrary.update({
            where: { id: slugTaken.id },
            data: { slug: `${slugTaken.slug}-legacy-${slugTaken.id.slice(-6)}`, isArchived: true, catalogSource: "legacy" },
          });
        }
      }
      const updated = await prisma.exerciseLibrary.update({
        where: { id: hit.oldId },
        data: { ...data, aliases },
      });
      exerciseId = updated.id;
    } else {
      const created = await prisma.exerciseLibrary.upsert({
        where: { slug: ex.slug },
        create: data,
        update: data,
      });
      exerciseId = created.id;
    }

    await prisma.exerciseCatalogMeta.upsert({
      where: { exerciseLibraryId: exerciseId },
      create: {
        slug: ex.slug,
        exerciseLibraryId: exerciseId,
        nameEn: ex.nameEn,
        aliases: ex.aliases,
        searchText: ex.searchText,
        trainingCategory: ex.isStretch ? "mobility" : ex.exerciseType,
        trainingLocations: ex.trainingLocations,
        payload: {
          catalogSource: "workout-guide",
          frames: ex.frames,
          commonMistakes: ex.commonMistakes,
          safetyTips: ex.safetyTips,
          primaryMuscle: ex.primaryMuscle,
          secondaryMusclesSource: ex.secondaryMusclesSource,
        },
      },
      update: {
        slug: ex.slug,
        nameEn: ex.nameEn,
        aliases: ex.aliases,
        searchText: ex.searchText,
        trainingCategory: ex.isStretch ? "mobility" : ex.exerciseType,
        trainingLocations: ex.trainingLocations,
        payload: {
          catalogSource: "workout-guide",
          frames: ex.frames,
          commonMistakes: ex.commonMistakes,
          safetyTips: ex.safetyTips,
          primaryMuscle: ex.primaryMuscle,
          secondaryMusclesSource: ex.secondaryMusclesSource,
        },
      },
    });
  }

  for (const row of archived) {
    await prisma.exerciseLibrary.update({
      where: { id: row.id },
      data: { isArchived: true, catalogSource: row.catalogSource === "workout-guide" ? "workout-guide" : "legacy" },
    });
  }

  const visible = await prisma.exerciseLibrary.count({ where: { isArchived: false } });
  const archivedCount = await prisma.exerciseLibrary.count({ where: { isArchived: true } });
  console.log(JSON.stringify({ visible, archivedCount }));
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
