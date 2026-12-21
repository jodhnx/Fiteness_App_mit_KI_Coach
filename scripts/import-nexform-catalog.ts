/**
 * Catalog import. Dry-run is the default.
 * Write mode: --apply --local-test
 * Target must be 127.0.0.1:55432/nexform_wearable_test.
 */
export {};

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { normalizeCatalogText } from "../src/lib/catalog-search";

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
const ONLY = process.argv.includes("--foods") ? "foods" : process.argv.includes("--exercises") ? "exercises" : "both";
const root = join(process.cwd(), ".tmp-catalog", "NEXFORM_DATABASE_EXPORT");
const progressFile = join(process.cwd(), ".tmp-catalog", "import-progress.json");

type ExerciseRow = {
  slug: string;
  name: string;
  muscleGroup: string;
  difficulty: string;
  description: string;
  instructions: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  isCompound: boolean;
  imageUrl?: string | null;
};

type FoodRow = {
  slug: string;
  name: string;
  brand: string | null;
  category: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  servingG: number;
  barcode: string | null;
  offCode: string | null;
  dataSource: string;
  imageUrl?: string | null;
};

type Counts = {
  input: number;
  created: number;
  updated: number;
  unchanged: number;
  conflicts: number;
  invalid: number;
};

function emptyCounts(input: number): Counts {
  return { input, created: 0, updated: 0, unchanged: 0, conflicts: 0, invalid: 0 };
}

function balanced(counts: Counts): boolean {
  return counts.input === counts.created + counts.updated + counts.unchanged + counts.conflicts + counts.invalid;
}

function loadJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(root, rel), "utf8"));
}

function sameExercise(a: ExerciseRow, b: {
  name: string;
  muscleGroup: string;
  difficulty: string;
  description: string;
  instructions: string;
  equipment: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  isCompound: boolean;
}): boolean {
  return (
    a.name === b.name &&
    a.muscleGroup === b.muscleGroup &&
    a.difficulty === b.difficulty &&
    a.description === b.description &&
    a.instructions === b.instructions &&
    a.equipment === b.equipment &&
    a.isCompound === b.isCompound &&
    a.primaryMuscles.join("|") === b.primaryMuscles.join("|") &&
    a.secondaryMuscles.join("|") === b.secondaryMuscles.join("|")
  );
}

function sameFood(a: FoodRow, b: {
  name: string;
  brand: string | null;
  category: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  servingG: number;
  barcode: string | null;
  offCode: string | null;
  dataSource: string;
}): boolean {
  return (
    a.name === b.name &&
    a.brand === b.brand &&
    a.category === b.category &&
    a.calories === b.calories &&
    a.proteinG === b.proteinG &&
    a.carbsG === b.carbsG &&
    a.fatG === b.fatG &&
    a.fiberG === b.fiberG &&
    a.servingG === b.servingG &&
    a.barcode === b.barcode &&
    a.offCode === b.offCode &&
    a.dataSource === b.dataSource
  );
}

function exerciseSearchText(row: ExerciseRow, meta: Record<string, unknown> | undefined): string {
  const aliases = Array.isArray(meta?.aliases) ? meta.aliases.filter((v) => typeof v === "string") : [];
  const nameEn = typeof meta?.nameEn === "string" ? meta.nameEn : "";
  return normalizeCatalogText([row.name, row.slug, nameEn, ...aliases].join(" "));
}

function foodSearchText(row: FoodRow, meta: Record<string, unknown> | undefined): string {
  const aliases = Array.isArray(meta?.aliases) ? meta.aliases.filter((v) => typeof v === "string") : [];
  return normalizeCatalogText([row.name, row.brand ?? "", row.slug, ...aliases].join(" "));
}

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const exercises = loadJson("01_TRAINING/exercises.json") as ExerciseRow[];
  const exerciseMeta = loadJson("01_TRAINING/exercise_metadata.json") as Record<string, Record<string, unknown>>;
  const foods = loadJson("02_FOOD/foods.json") as FoodRow[];
  const foodMeta = loadJson("02_FOOD/food_metadata.json") as Record<string, Record<string, unknown>>;

  const report: Record<string, unknown> = { mode: APPLY ? "apply" : "dry-run", only: ONLY };

  if (ONLY !== "foods") {
    const counts = emptyCounts(exercises.length);
    const existing = await prisma.exerciseLibrary.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        muscleGroup: true,
        difficulty: true,
        description: true,
        instructions: true,
        equipment: true,
        primaryMuscles: true,
        secondaryMuscles: true,
        isCompound: true,
      },
    });
    const bySlug = new Map(existing.map((row) => [row.slug, row]));
    const metaSlugs = new Set(
      (await prisma.exerciseCatalogMeta.findMany({ select: { slug: true } })).map((row) => row.slug)
    );
    const pending: ExerciseRow[] = [];
    for (const row of exercises) {
      if (!row.slug || !exerciseMeta[row.slug]) {
        counts.invalid += 1;
        continue;
      }
      const current = bySlug.get(row.slug);
      if (!current) {
        counts.created += 1;
        pending.push(row);
        continue;
      }
      if (sameExercise(row, current) && metaSlugs.has(row.slug)) counts.unchanged += 1;
      else {
        counts.updated += 1;
        pending.push(row);
      }
    }
    report.exercises = { ...counts, balanced: balanced(counts) };
    if (APPLY) {
      for (let i = 0; i < pending.length; i += 100) {
        const batch = pending.slice(i, i + 100);
        await prisma.$transaction(async (tx) => {
          for (const row of batch) {
            const saved = await tx.exerciseLibrary.upsert({
              where: { slug: row.slug },
              create: {
                slug: row.slug,
                name: row.name,
                muscleGroup: row.muscleGroup as never,
                difficulty: row.difficulty as never,
                description: row.description,
                instructions: row.instructions,
                equipment: row.equipment as never,
                primaryMuscles: row.primaryMuscles,
                secondaryMuscles: row.secondaryMuscles,
                isCompound: row.isCompound,
                imageUrl: row.imageUrl ?? null,
              },
              update: {
                name: row.name,
                muscleGroup: row.muscleGroup as never,
                difficulty: row.difficulty as never,
                description: row.description,
                instructions: row.instructions,
                equipment: row.equipment as never,
                primaryMuscles: row.primaryMuscles,
                secondaryMuscles: row.secondaryMuscles,
                isCompound: row.isCompound,
              },
            });
            const meta = exerciseMeta[row.slug];
            const aliases = Array.isArray(meta.aliases) ? meta.aliases.filter((v): v is string => typeof v === "string") : [];
            const locations = Array.isArray(meta.trainingLocations)
              ? meta.trainingLocations.filter((v): v is string => typeof v === "string")
              : [];
            await tx.exerciseCatalogMeta.upsert({
              where: { slug: row.slug },
              create: {
                slug: row.slug,
                exerciseLibraryId: saved.id,
                nameEn: typeof meta.nameEn === "string" ? meta.nameEn : null,
                aliases,
                searchText: exerciseSearchText(row, meta),
                trainingCategory: typeof meta.trainingCategory === "string" ? meta.trainingCategory : null,
                trainingLocations: locations,
                payload: JSON.parse(JSON.stringify(meta)),
              },
              update: {
                exerciseLibraryId: saved.id,
                nameEn: typeof meta.nameEn === "string" ? meta.nameEn : null,
                aliases,
                searchText: exerciseSearchText(row, meta),
                trainingCategory: typeof meta.trainingCategory === "string" ? meta.trainingCategory : null,
                trainingLocations: locations,
                payload: JSON.parse(JSON.stringify(meta)),
              },
            });
          }
        });
        writeFileSync(progressFile, JSON.stringify({ exercisesDone: Math.min(i + 100, pending.length) }));
      }
    }
  }

  if (ONLY !== "exercises") {
    const counts = emptyCounts(foods.length);
    const existing = await prisma.foodItem.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        brand: true,
        category: true,
        calories: true,
        proteinG: true,
        carbsG: true,
        fatG: true,
        fiberG: true,
        servingG: true,
        barcode: true,
        offCode: true,
        dataSource: true,
        userId: true,
      },
    });
    const bySlug = new Map(existing.map((row) => [row.slug, row]));
    const barcodeOwner = new Map<string, string>();
    const offOwner = new Map<string, string>();
    for (const row of existing) {
      if (row.barcode) barcodeOwner.set(row.barcode, row.slug);
      if (row.offCode) offOwner.set(row.offCode, row.slug);
    }
    const foodMetaSlugs = new Set(
      (await prisma.foodCatalogMeta.findMany({ select: { slug: true } })).map((row) => row.slug)
    );
    const pending: FoodRow[] = [];
    const conflictSlugs: string[] = [];
    for (const row of foods) {
      if (!row.slug || !foodMeta[row.slug]) {
        counts.invalid += 1;
        continue;
      }
      const current = bySlug.get(row.slug);
      const barcodeClash = row.barcode ? barcodeOwner.get(row.barcode) : undefined;
      const offClash = row.offCode ? offOwner.get(row.offCode) : undefined;
      if ((barcodeClash && barcodeClash !== row.slug) || (offClash && offClash !== row.slug) || (current && current.userId)) {
        counts.conflicts += 1;
        if (conflictSlugs.length < 20) conflictSlugs.push(row.slug);
        continue;
      }
      if (!current) {
        counts.created += 1;
        pending.push(row);
        continue;
      }
      if (sameFood(row, current) && foodMetaSlugs.has(row.slug)) counts.unchanged += 1;
      else {
        counts.updated += 1;
        pending.push(row);
      }
    }
    report.foods = { ...counts, balanced: balanced(counts), conflictSample: conflictSlugs };
    if (APPLY) {
      for (let i = 0; i < pending.length; i += 500) {
        const batch = pending.slice(i, i + 500);
        await prisma.$transaction(async (tx) => {
          for (const row of batch) {
            const saved = await tx.foodItem.upsert({
              where: { slug: row.slug },
              create: {
                slug: row.slug,
                name: row.name,
                brand: row.brand,
                category: row.category as never,
                calories: row.calories,
                proteinG: row.proteinG,
                carbsG: row.carbsG,
                fatG: row.fatG,
                fiberG: row.fiberG,
                servingG: row.servingG,
                barcode: row.barcode,
                offCode: row.offCode,
                dataSource: row.dataSource,
                imageUrl: row.imageUrl ?? null,
                userId: null,
              },
              update: {
                name: row.name,
                brand: row.brand,
                category: row.category as never,
                calories: row.calories,
                proteinG: row.proteinG,
                carbsG: row.carbsG,
                fatG: row.fatG,
                fiberG: row.fiberG,
                servingG: row.servingG,
                barcode: row.barcode,
                offCode: row.offCode,
                dataSource: row.dataSource,
              },
            });
            if (saved.userId) throw new Error("private food row");
            const meta = foodMeta[row.slug];
            const aliases = Array.isArray(meta.aliases) ? meta.aliases.filter((v): v is string => typeof v === "string") : [];
            const countries = Array.isArray(meta.countries) ? meta.countries.filter((v): v is string => typeof v === "string") : [];
            await tx.foodCatalogMeta.upsert({
              where: { slug: row.slug },
              create: {
                slug: row.slug,
                foodItemId: saved.id,
                aliases,
                countries,
                searchText: foodSearchText(row, meta),
                referenceUnit: typeof meta.referenceUnit === "string" ? meta.referenceUnit : "100g",
                payload: JSON.parse(JSON.stringify(meta)),
              },
              update: {
                foodItemId: saved.id,
                aliases,
                countries,
                searchText: foodSearchText(row, meta),
                referenceUnit: typeof meta.referenceUnit === "string" ? meta.referenceUnit : "100g",
                payload: JSON.parse(JSON.stringify(meta)),
              },
            });
          }
        });
        const prev = existsSync(progressFile) ? JSON.parse(readFileSync(progressFile, "utf8")) as Record<string, number> : {};
        writeFileSync(progressFile, JSON.stringify({ ...prev, foodsDone: Math.min(i + 500, pending.length) }));
        if ((i / 500) % 10 === 0) console.log("foods", Math.min(i + 500, pending.length), "/", pending.length);
      }
    }
  }

  console.log(JSON.stringify(report));
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "import failed");
  process.exit(1);
});
