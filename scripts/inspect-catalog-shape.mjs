import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), ".tmp-catalog", "NEXFORM_DATABASE_EXPORT");
const load = (rel) => JSON.parse(readFileSync(join(root, rel), "utf8"));

const exercises = load("01_TRAINING/exercises.json");
const foods = load("02_FOOD/foods.json");
const exMeta = load("01_TRAINING/exercise_metadata.json");
const foodMeta = load("02_FOOD/food_metadata.json");
const aliases = load("02_FOOD/food_aliases.json");
const portions = load("02_FOOD/food_portions.json");

const instrBad = exercises.filter((row) => !/^[^\r\n]+\n[^\r\n]+\n[^\r\n]+$/.test(row.instructions)).length;
const descBad = exercises.filter((row) => typeof row.description !== "string" || row.description.length < 40).length;
const foodBound = foods.filter((row) =>
  row.calories > 900 || row.proteinG > 100 || row.carbsG > 100 || row.fatG > 100 ||
  (row.fiberG != null && (row.fiberG < 0 || row.fiberG > 100)) ||
  !(row.servingG > 0)
).length;
const barcodeBad = foods.filter((row) => row.barcode != null && !/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(row.barcode)).length;
const offDup = new Set();
let offCollisions = 0;
for (const row of foods) {
  if (!row.offCode) continue;
  if (offDup.has(row.offCode)) offCollisions += 1;
  offDup.add(row.offCode);
}

const exSample = exMeta[exercises[0].slug];
const foodSample = foodMeta[foods[0].slug];
const aliasShape = Array.isArray(aliases) ? "array" : typeof aliases;
const portionShape = Array.isArray(portions) ? "array" : typeof portions;

console.log(JSON.stringify({
  exerciseRows: exercises.length,
  instrBad,
  descBad,
  foodBound,
  barcodeBad,
  offCollisions,
  exerciseMetaFields: exSample ? Object.keys(exSample).sort() : [],
  foodMetaFields: foodSample ? Object.keys(foodSample).sort() : [],
  aliasShape,
  aliasKeys: aliasShape === "object" ? Object.keys(aliases).length : aliases.length,
  portionShape,
  portionKeys: portionShape === "object" ? Object.keys(portions).length : portions.length,
}));
