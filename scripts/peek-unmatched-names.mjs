import { readFileSync } from "node:fs";
const catalog = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercises.json", "utf8"));
const meta = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercise_metadata.json", "utf8"));
const free = JSON.parse(readFileSync(".tmp-catalog/free-exercise-db/exercises.json", "utf8"));
function norm(value) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
const freeNames = new Set(free.map((row) => norm(row.name)));
const unmatched = catalog.filter((row) => !(typeof row.imageUrl === "string" && row.imageUrl.startsWith("https://")));
const sample = unmatched.slice(0, 12).map((row) => meta[row.slug]?.nameEn ?? row.slug);
let loose = 0;
for (const row of unmatched) {
  const en = norm(meta[row.slug]?.nameEn);
  if (!en) continue;
  for (const name of freeNames) {
    if (name.includes(en) || en.includes(name)) {
      loose += 1;
      break;
    }
  }
}
console.log(JSON.stringify({ unmatched: unmatched.length, loose, sample }));
