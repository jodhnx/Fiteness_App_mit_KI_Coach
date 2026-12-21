import { readFileSync } from "node:fs";
const meta = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercise_metadata.json", "utf8"));
let withEn = 0;
let withSource = 0;
const sources = new Map();
for (const value of Object.values(meta)) {
  if (value && typeof value === "object" && typeof value.nameEn === "string" && value.nameEn.trim()) withEn += 1;
  const ref = value && typeof value === "object" ? value.sourceReference : null;
  if (typeof ref === "string" && ref) {
    withSource += 1;
    const key = ref.split(":")[0] ?? "other";
    sources.set(key, (sources.get(key) ?? 0) + 1);
  }
}
console.log(JSON.stringify({ keys: Object.keys(meta).length, withEn, withSource, sources: Object.fromEntries(sources) }));
