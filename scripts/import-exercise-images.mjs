/**
 * Match NEXFORM exercises to public-domain free-exercise-db images,
 * download start/end frames, convert to WebP, and write a local mapping.
 * Does not touch any database.
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import sharp from "sharp";

const ROOT = process.cwd();
const CATALOG = JSON.parse(
  readFileSync(join(ROOT, ".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercises.json"), "utf8")
);
const META = JSON.parse(
  readFileSync(join(ROOT, ".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercise_metadata.json"), "utf8")
);
const FREE = JSON.parse(readFileSync(join(ROOT, ".tmp-catalog/free-exercise-db/exercises.json"), "utf8"));

const OUT_DIR = join(ROOT, "public/exercises/images");
const MAP_PATH = join(ROOT, "src/data/exercise-image-map.json");
const UNCERTAIN_PATH = join(ROOT, "docs/exercise-image-uncertain.json");
const REPORT_PATH = join(ROOT, "docs/exercise-image-coverage.json");

const EQUIPMENT_MAP = {
  barbell: "BARBELL",
  dumbbell: "DUMBBELL",
  cable: "CABLE",
  machine: "MACHINE",
  "body only": "BODYWEIGHT",
  kettlebells: "KETTLEBELL",
  bands: "BAND",
  "medicine ball": "OTHER",
  "exercise ball": "OTHER",
  "foam roll": "OTHER",
  "e-z curl bar": "BARBELL",
  other: "OTHER",
};

const MUSCLE_MAP = {
  chest: "CHEST",
  lats: "BACK",
  "middle back": "BACK",
  "lower back": "BACK",
  traps: "BACK",
  shoulders: "SHOULDERS",
  biceps: "BICEPS",
  triceps: "TRICEPS",
  forearms: "FOREARMS",
  quadriceps: "LEGS",
  hamstrings: "LEGS",
  glutes: "LEGS",
  adductors: "LEGS",
  abductors: "LEGS",
  calves: "CALVES",
  abdominals: "ABS",
  neck: "SHOULDERS",
};

const STOP = new Set([
  "the", "a", "an", "with", "and", "or", "to", "of", "on", "in", "for",
  "übung", "mit", "der", "die", "das", "und",
]);

const FILLER = new Set(["medium", "grip", "grippe", "version", "exercise"]);

const VARIANT = new Set([
  "guillotine", "incline", "decline", "close", "wide", "reverse", "seated",
  "standing", "kneeling", "single", "one", "arm", "arms", "smith", "band",
  "bands", "chain", "chains", "powerlifting", "neutral", "hammer", "clock",
  "prone", "lying", "floor",
]);

function norm(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(value) {
  return new Set(
    norm(value)
      .split(" ")
      .filter((part) => part.length > 1 && !STOP.has(part) && !FILLER.has(part))
  );
}

function extraVariantTokens(queryTokens, candidateTokens) {
  return [...candidateTokens].filter((token) => !queryTokens.has(token) && VARIANT.has(token));
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let overlap = 0;
  for (const token of a) if (b.has(token)) overlap += 1;
  return overlap / new Set([...a, ...b]).size;
}

function freeEquipment(row) {
  return EQUIPMENT_MAP[String(row.equipment ?? "").toLowerCase()] ?? "OTHER";
}

function freeMuscle(row) {
  const primary = Array.isArray(row.primaryMuscles) ? row.primaryMuscles[0] : "";
  return MUSCLE_MAP[String(primary).toLowerCase()] ?? null;
}

function equipmentCompatible(ours, theirs) {
  if (!ours || !theirs) return true;
  if (ours === theirs) return true;
  if (ours === "SMITH_MACHINE" && (theirs === "MACHINE" || theirs === "BARBELL")) return true;
  if (ours === "NONE" && theirs === "BODYWEIGHT") return true;
  if (ours === "OTHER") return true;
  return false;
}

const freeIndex = FREE.filter((row) => row && typeof row.name === "string" && Array.isArray(row.images) && row.images.length)
  .map((row) => ({
    id: row.id,
    name: row.name,
    nameNorm: norm(row.name),
    idNorm: norm(String(row.id ?? "").replace(/_/g, " ")),
    tokens: tokens(row.name),
    canonical: [...tokens(row.name)].sort().join(" "),
    equipment: freeEquipment(row),
    muscle: freeMuscle(row),
    images: row.images,
    instructions: row.instructions ?? [],
  }));

const byExact = new Map();
for (const row of freeIndex) {
  if (!byExact.has(row.nameNorm)) byExact.set(row.nameNorm, row);
  if (!byExact.has(row.idNorm)) byExact.set(row.idNorm, row);
  if (!byExact.has(row.canonical)) byExact.set(row.canonical, row);
}

function queriesFor(exercise) {
  const meta = META[exercise.slug] ?? {};
  const values = [
    meta.nameEn,
    exercise.slug.replace(/-/g, " "),
    exercise.name,
    ...(Array.isArray(meta.aliases) ? meta.aliases : []),
  ];
  return [...new Set(values.map(norm).filter(Boolean))];
}

function scoreCandidate(exercise, queryTokens, candidate) {
  const nameScore = jaccard(queryTokens, candidate.tokens);
  const muscleOk = !candidate.muscle || candidate.muscle === exercise.muscleGroup
    || (exercise.muscleGroup === "LEGS" && candidate.muscle === "CALVES")
    || (exercise.muscleGroup === "CALVES" && candidate.muscle === "LEGS");
  const equipOk = equipmentCompatible(exercise.equipment, candidate.equipment);
  let score = nameScore;
  if (muscleOk) score += 0.08;
  else score -= 0.2;
  if (equipOk) score += 0.08;
  else score -= 0.25;
  return { score, muscleOk, equipOk, nameScore };
}

function matchExercise(exercise) {
  const queries = queriesFor(exercise);
  for (const query of queries) {
    const exact = byExact.get(query) ?? byExact.get([...tokens(query)].sort().join(" "));
    if (
      exact &&
      equipmentCompatible(exercise.equipment, exact.equipment) &&
      extraVariantTokens(tokens(query), exact.tokens).length === 0
    ) {
      return { kind: "exact", candidate: exact, score: 1, query };
    }
  }

  let best = null;
  for (const query of queries) {
    const qTokens = tokens(query);
    if (qTokens.size < 2) continue;
    for (const candidate of freeIndex) {
      if (extraVariantTokens(qTokens, candidate.tokens).length > 0) continue;
      const result = scoreCandidate(exercise, qTokens, candidate);
      if (!best || result.score > best.score) {
        best = { kind: "fuzzy", candidate, query, ...result };
      }
    }
  }
  return best;
}

async function download(url, dest) {
  if (existsSync(dest) && statSync(dest).size > 1000) return true;
  const res = await fetch(url);
  if (!res.ok || !res.body) return false;
  mkdirSync(join(dest, ".."), { recursive: true });
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
  return existsSync(dest) && statSync(dest).size > 1000;
}

async function toWebp(input, dest, size) {
  mkdirSync(join(dest, ".."), { recursive: true });
  let pipelineSharp = sharp(input, { failOn: "none" }).rotate();
  if (size) {
    pipelineSharp = pipelineSharp.resize(size, size, {
      fit: "contain",
      background: { r: 244, g: 246, b: 248, alpha: 1 },
    });
  } else {
    pipelineSharp = pipelineSharp.resize(720, 720, {
      fit: "inside",
      withoutEnlargement: true,
    });
  }
  await pipelineSharp.webp({ quality: 78 }).toFile(dest);
}

function poseSvg(exercise, phase) {
  const slug = exercise.slug;
  const text = `${slug} ${exercise.name}`.toLowerCase();
  const start = phase === "start";
  let figure = "";
  if (/squat|lunge|leg-press|step/.test(text)) {
    figure = start
      ? `<circle cx="160" cy="58" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 74 v52 M160 96 h-28 M160 96 h28 M160 126 l-18 42 M160 126 l18 42" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="160" cy="78" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 94 v36 l-28 34 M160 130 l28 34 M132 164 h-16 M188 164 h16" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else if (/deadlift|hinge|good-morning|rdl|swing/.test(text)) {
    figure = start
      ? `<circle cx="118" cy="92" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M130 104 l48 26 M178 130 l-6 50 M178 130 l34 38 M148 118 h42" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="160" cy="56" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 72 v58 M160 96 h-30 M160 96 h30 M160 130 l-16 42 M160 130 l16 42" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else if (/row|pulldown|pull-up|chin|face-pull/.test(text)) {
    figure = start
      ? `<circle cx="160" cy="58" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 74 v58 M160 96 l-36 -22 M160 96 l36 -22 M160 132 l-16 40 M160 132 l16 40" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="160" cy="58" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 74 v58 M160 100 l-34 16 M160 100 l34 16 M160 132 l-16 40 M160 132 l16 40" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else if (/press|push|dip|fly/.test(text)) {
    figure = start
      ? `<circle cx="160" cy="70" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 86 v56 M160 108 h-34 v-22 M160 108 h34 v-22 M160 142 l-16 36 M160 142 l16 36" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="160" cy="58" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 74 v58 M160 96 h-40 M160 96 h40 M120 96 v-24 M200 96 v-24 M160 132 l-16 40 M160 132 l16 40" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else if (/curl|raise|extension/.test(text)) {
    figure = start
      ? `<circle cx="160" cy="56" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 72 v62 M160 96 l-28 28 M160 96 l28 28 M160 134 l-14 38 M160 134 l14 38" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="160" cy="56" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 72 v62 M160 98 l-26 -8 l-6 -28 M160 98 l26 -8 l6 -28 M160 134 l-14 38 M160 134 l14 38" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else if (/plank|crunch|sit-up|hollow|pallof/.test(text)) {
    figure = start
      ? `<circle cx="78" cy="118" r="12" fill="none" stroke="#334155" stroke-width="6"/><path d="M90 122 h92 l28 8 M182 130 l22 22 M118 122 v24" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="92" cy="96" r="12" fill="none" stroke="#334155" stroke-width="6"/><path d="M104 104 h70 l30 -18 M174 86 l24 28 M128 104 v26" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else if (/run|jog|bike|cycle|cardio|jump|skip/.test(text)) {
    figure = start
      ? `<circle cx="150" cy="52" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M150 68 l-6 42 l-24 36 M144 110 l30 16 l18 34 M132 86 l-26 12 M154 88 l30 -6" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="158" cy="50" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M156 66 l10 40 l26 34 M166 106 l-28 18 l-16 36 M140 84 l-28 8 M162 86 l32 10" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  } else {
    figure = start
      ? `<circle cx="160" cy="56" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 72 v60 M160 96 h-32 M160 96 h32 M160 132 l-16 40 M160 132 l16 40" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`
      : `<circle cx="160" cy="56" r="14" fill="none" stroke="#334155" stroke-width="6"/><path d="M160 72 v60 M160 96 l-28 -16 M160 96 l28 -16 M160 132 l-16 40 M160 132 l16 40" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>`;
  }
  return Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 320 320">
  <rect width="320" height="320" fill="#f4f6f8"/>
  ${figure}
</svg>`);
}

async function writeIllustration(exercise, dir) {
  await toWebp(poseSvg(exercise, "start"), join(dir, "start.webp"));
  await toWebp(poseSvg(exercise, "end"), join(dir, "end.webp"));
  await toWebp(join(dir, "start.webp"), join(dir, "thumb.webp"), 128);
}

async function mapPool(items, limit, worker) {
  const ret = [];
  let i = 0;
  async function run() {
    while (i < items.length) {
      const idx = i++;
      ret[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return ret;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(join(ROOT, "docs"), { recursive: true });
  mkdirSync(join(ROOT, ".tmp-catalog/free-images"), { recursive: true });

  const mapping = {};
  const uncertain = [];
  let photos = 0;
  let illustrations = 0;
  let completePairs = 0;
  let reused = 0;

  await mapPool(CATALOG, 6, async (exercise) => {
    const dir = join(OUT_DIR, exercise.slug);
    mkdirSync(dir, { recursive: true });
    const match = matchExercise(exercise);
    const high =
      match &&
      (match.kind === "exact" ||
        (match.score >= 0.86 && match.muscleOk && match.equipOk && match.nameScore >= 0.72));
    const maybe =
      match &&
      !high &&
      match.score >= 0.7 &&
      match.muscleOk &&
      match.equipOk;

    if (maybe) {
      uncertain.push({
        slug: exercise.slug,
        name: exercise.name,
        candidate: match.candidate.name,
        score: Number(match.score.toFixed(3)),
        query: match.query,
      });
    }

    let source = "illustration";
    let startOk = false;
    let endOk = false;

    if (high) {
      const images = match.candidate.images;
      const startUrl = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${images[0]}`;
      const endUrl = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${images[1] ?? images[0]}`;
      const cacheKey = String(match.candidate.id ?? exercise.slug).replace(/[^\w.-]+/g, "_");
      const startJpg = join(ROOT, ".tmp-catalog/free-images", `${cacheKey}-0.jpg`);
      const endJpg = join(ROOT, ".tmp-catalog/free-images", `${cacheKey}-1.jpg`);
      try {
        startOk = await download(startUrl, startJpg);
        endOk = await download(endUrl, endJpg);
      } catch {
        startOk = false;
        endOk = false;
      }
      if (startOk) {
        await toWebp(startJpg, join(dir, "start.webp"));
        await toWebp(endOk ? endJpg : startJpg, join(dir, "end.webp"));
        await toWebp(join(dir, "start.webp"), join(dir, "thumb.webp"), 128);
        source = "free-exercise-db";
        photos += 1;
        if (endOk && images[1]) completePairs += 1;
      }
    }

    if (!startOk) {
      const existingPhoto = join(ROOT, "public/exercises/photos", `${exercise.slug}.jpg`);
      if (existsSync(existingPhoto)) {
        await toWebp(existingPhoto, join(dir, "start.webp"));
        await toWebp(existingPhoto, join(dir, "end.webp"));
        await toWebp(join(dir, "start.webp"), join(dir, "thumb.webp"), 128);
        source = "existing-photo";
        photos += 1;
        reused += 1;
      } else {
        await writeIllustration(exercise, dir);
        illustrations += 1;
      }
    }

    mapping[exercise.slug] = {
      slug: exercise.slug,
      name: exercise.name,
      thumb: `/exercises/images/${exercise.slug}/thumb.webp`,
      start: `/exercises/images/${exercise.slug}/start.webp`,
      end: `/exercises/images/${exercise.slug}/end.webp`,
      source,
      matchedName: high ? match.candidate.name : null,
    };
  });

  writeFileSync(MAP_PATH, JSON.stringify(mapping, null, 2));
  writeFileSync(UNCERTAIN_PATH, JSON.stringify(uncertain, null, 2));

  let bytes = 0;
  let missing = 0;
  for (const exercise of CATALOG) {
    for (const file of ["thumb.webp", "start.webp", "end.webp"]) {
      const path = join(OUT_DIR, exercise.slug, file);
      if (!existsSync(path)) missing += 1;
      else bytes += statSync(path).size;
    }
  }

  const report = {
    exercises: CATALOG.length,
    mapped: Object.keys(mapping).length,
    photos,
    illustrations,
    reusedExistingPhotos: reused,
    completeStartEndPhotos: completePairs,
    uncertain: uncertain.length,
    missingFiles: missing,
    coveragePercent: Number((((CATALOG.length - missing / 3) / CATALOG.length) * 100).toFixed(2)),
    bytes,
  };
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "import failed");
  process.exit(1);
});
