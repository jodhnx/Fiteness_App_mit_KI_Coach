import { existsSync, readFileSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

const catalog = JSON.parse(
  readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercises.json", "utf8")
);
const mapping = JSON.parse(readFileSync("src/data/exercise-image-map.json", "utf8"));

let thumbs = 0;
let pairs = 0;
let missing = 0;
let bytes = 0;
const missingRows = [];

for (const exercise of catalog) {
  const row = mapping[exercise.slug];
  const files = ["thumb.webp", "start.webp", "end.webp"];
  let ok = Boolean(row);
  for (const file of files) {
    const path = join("public/exercises/images", exercise.slug, file);
    if (!existsSync(path) || statSync(path).size < 200) {
      ok = false;
      missing += 1;
    } else {
      bytes += statSync(path).size;
    }
  }
  if (ok) {
    thumbs += 1;
    if (existsSync(join("public/exercises/images", exercise.slug, "start.webp")) &&
        existsSync(join("public/exercises/images", exercise.slug, "end.webp"))) {
      pairs += 1;
    }
  } else {
    missingRows.push(exercise.slug);
  }
}

const dirs = existsSync("public/exercises/images")
  ? readdirSync("public/exercises/images", { withFileTypes: true }).filter((d) => d.isDirectory()).length
  : 0;

const report = {
  exercises: catalog.length,
  thumbs,
  startEndPairs: pairs,
  missingExercises: missingRows.length,
  missingFiles: missing,
  coveragePercent: Number(((thumbs / catalog.length) * 100).toFixed(2)),
  bytes,
  megabytes: Number((bytes / 1024 / 1024).toFixed(2)),
  imageDirs: dirs,
};

console.log(JSON.stringify(report, null, 2));
if (thumbs !== catalog.length || missing > 0) {
  console.error("coverage failed", missingRows.slice(0, 10));
  process.exit(1);
}
