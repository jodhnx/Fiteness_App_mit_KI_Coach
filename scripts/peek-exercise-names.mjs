import { readFileSync } from "node:fs";
const meta = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercise_metadata.json", "utf8"));
const free = JSON.parse(readFileSync(".tmp-catalog/free-exercise-db/exercises.json", "utf8"));
const metaNames = Object.values(meta).slice(0, 8).map((row) => row.nameEn);
const freeNames = (Array.isArray(free) ? free : []).slice(0, 8).map((row) => row.name);
console.log(JSON.stringify({
  freeIsArray: Array.isArray(free),
  freeType: typeof free,
  freeKeys: Array.isArray(free) ? Object.keys(free[0] ?? {}) : Object.keys(free).slice(0, 8),
  metaNames,
  freeNames,
}));
