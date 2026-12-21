/**
 * Offline catalog check. Prints counts only.
 * Does not connect to a database.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), ".tmp-catalog", "NEXFORM_DATABASE_EXPORT");

function load(rel) {
  return JSON.parse(readFileSync(join(root, rel), "utf8"));
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value && Array.isArray(value.items)) return value.items;
  if (value && Array.isArray(value.exercises)) return value.exercises;
  if (value && Array.isArray(value.foods)) return value.foods;
  return null;
}

const muscles = new Set(["CHEST","BACK","SHOULDERS","BICEPS","TRICEPS","LEGS","ABS","FOREARMS","CALVES","CARDIO"]);
const difficulty = new Set(["BEGINNER","INTERMEDIATE","ADVANCED"]);
const equipment = new Set(["BARBELL","DUMBBELL","CABLE","MACHINE","BODYWEIGHT","KETTLEBELL","BAND","SMITH_MACHINE","OTHER","NONE"]);
const foodCats = new Set(["MEAT","FISH","DAIRY","VEGETABLES","FRUIT","DRINKS","SWEETS","FAST_FOOD","FITNESS","GRAINS","LEGUMES","OILS","OTHER"]);

const exercises = asArray(load("01_TRAINING/exercises.json"));
const exerciseMeta = load("01_TRAINING/exercise_metadata.json");
const foods = asArray(load("02_FOOD/foods.json"));
const foodMeta = load("02_FOOD/food_metadata.json");
const austria = asArray(load("02_FOOD/foods_austria.json"));

function slugSet(rows) {
  const set = new Set();
  let missing = 0;
  for (const row of rows ?? []) {
    if (!row || typeof row.slug !== "string" || !row.slug) missing += 1;
    else set.add(row.slug);
  }
  return { unique: set.size, missing, rows: rows?.length ?? 0, set };
}

const ex = slugSet(exercises);
const food = slugSet(foods);
const at = slugSet(austria);
const metaKeys = exerciseMeta && !Array.isArray(exerciseMeta) ? Object.keys(exerciseMeta) : [];
const foodMetaKeys = foodMeta && !Array.isArray(foodMeta) ? Object.keys(foodMeta) : [];

let badExercise = 0;
for (const row of exercises ?? []) {
  if (!muscles.has(row.muscleGroup) || !difficulty.has(row.difficulty) || !equipment.has(row.equipment)) badExercise += 1;
  if (typeof row.name !== "string" || typeof row.description !== "string" || typeof row.instructions !== "string") badExercise += 1;
}
let badFood = 0;
let barcodeDup = 0;
const barcodes = new Set();
for (const row of foods ?? []) {
  if (row.category && !foodCats.has(row.category)) badFood += 1;
  for (const key of ["calories","proteinG","carbsG","fatG"]) {
    if (typeof row[key] !== "number" || !Number.isFinite(row[key])) badFood += 1;
  }
  if (row.barcode) {
    if (barcodes.has(row.barcode)) barcodeDup += 1;
    barcodes.add(row.barcode);
  }
}

const metaMissing = [...ex.set].filter((slug) => !metaKeys.includes(slug)).length;
const foodMetaMissing = [...food.set].filter((slug) => !foodMetaKeys.includes(slug)).length;
const austriaOutside = [...at.set].filter((slug) => !food.set.has(slug)).length;

console.log(JSON.stringify({
  exercises: ex.rows,
  exerciseSlugs: ex.unique,
  exerciseMetaKeys: metaKeys.length,
  exerciseInvalid: badExercise,
  exerciseMetaMissing: metaMissing,
  foods: food.rows,
  foodSlugs: food.unique,
  foodMetaKeys: foodMetaKeys.length,
  foodInvalid: badFood,
  foodMetaMissing,
  barcodeDuplicates: barcodeDup,
  austria: at.rows,
  austriaSlugs: at.unique,
  austriaOutsideMain: austriaOutside,
}));
