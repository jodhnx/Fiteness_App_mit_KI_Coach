import { readFileSync, writeFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercises.json", "utf8"));
const meta = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercise_metadata.json", "utf8"));
const free = JSON.parse(readFileSync(".tmp-catalog/free-exercise-db/exercises.json", "utf8"));

function norm(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const byName = new Map();
const freeRows = [];
for (const row of free) {
  if (!row || typeof row.name !== "string") continue;
  const image = Array.isArray(row.images) && typeof row.images[0] === "string" ? row.images[0] : null;
  if (!image) continue;
  byName.set(norm(row.name), image);
  freeRows.push({ name: norm(row.name), image });
}

function tokens(value) {
  return new Set(value.split(" ").filter((part) => part.length > 1));
}

function bestFreeMatch(query) {
  const exact = byName.get(query);
  if (exact) return exact;
  const qTokens = tokens(query);
  if (qTokens.size < 2) return null;
  let best = null;
  let bestScore = 0;
  for (const row of freeRows) {
    const fTokens = tokens(row.name);
    let overlap = 0;
    for (const token of qTokens) if (fTokens.has(token)) overlap += 1;
    const union = new Set([...qTokens, ...fTokens]).size;
    const score = union === 0 ? 0 : overlap / union;
    const prefix = row.name.startsWith(query) || query.startsWith(row.name);
    if ((score >= 0.72 || (prefix && overlap >= 2)) && score > bestScore) {
      bestScore = score;
      best = row.image;
    }
  }
  return best;
}

let catalogUrl = 0;
let matched = 0;
let unmatched = 0;
const map = {};
for (const row of catalog) {
  if (typeof row.imageUrl === "string" && row.imageUrl.startsWith("https://")) {
    catalogUrl += 1;
    map[row.slug] = { kind: "catalog", path: row.imageUrl };
    continue;
  }
  const en = meta[row.slug]?.nameEn;
  const hit = bestFreeMatch(norm(en)) ?? bestFreeMatch(norm(row.slug.replace(/-/g, " ")));
  if (hit) {
    matched += 1;
    map[row.slug] = { kind: "free", path: hit };
  } else {
    unmatched += 1;
    map[row.slug] = { kind: "illustration", path: null };
  }
}

writeFileSync(".tmp-catalog/exercise-image-map.json", JSON.stringify(map));
console.log(JSON.stringify({ catalog: catalog.length, free: free.length, catalogUrl, matched, unmatched }));
