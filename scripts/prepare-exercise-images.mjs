/**
 * Downloads matched public-domain exercise photos and writes a local illustration
 * for every exercise that has no photo. Does not print catalog rows.
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

const catalog = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercises.json", "utf8"));
const meta = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercise_metadata.json", "utf8"));
const map = JSON.parse(readFileSync(".tmp-catalog/exercise-image-map.json", "utf8"));

const photoDir = join("public", "exercises", "photos");
const artDir = join("public", "exercises", "art");
mkdirSync(photoDir, { recursive: true });
mkdirSync(artDir, { recursive: true });

const MUSCLE_COLOR = {
  CHEST: "#e11d48",
  BACK: "#0284c7",
  SHOULDERS: "#d97706",
  BICEPS: "#7c3aed",
  TRICEPS: "#4f46e5",
  LEGS: "#059669",
  ABS: "#0891b2",
  FOREARMS: "#ea580c",
  CALVES: "#65a30d",
  CARDIO: "#c026d3",
};

function poseFor(slug, category) {
  const text = `${slug} ${category ?? ""}`.toLowerCase();
  if (/run|jog|bike|cycle|row-erg|cardio|jump/.test(text)) return "cardio";
  if (/squat|lunge|leg-press|step/.test(text)) return "squat";
  if (/deadlift|hinge|good-morning|rdl/.test(text)) return "hinge";
  if (/row|pulldown|pull-up|chin|face-pull/.test(text)) return "pull";
  if (/press|push|dip|fly/.test(text)) return "press";
  if (/curl|raise|extension/.test(text)) return "arms";
  if (/plank|crunch|sit-up|hollow/.test(text)) return "core";
  return "stand";
}

function figure(pose, color) {
  const stroke = color;
  if (pose === "squat") {
    return `<circle cx="160" cy="78" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M160 96 v36 l-28 34 M160 132 l28 34 M132 166 h-18 M188 166 h18 M146 112 h28" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (pose === "press") {
    return `<circle cx="160" cy="70" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M160 88 v70 M160 108 h-46 M160 108 h46 M114 108 v-28 M206 108 v-28 M160 158 l-22 40 M160 158 l22 40" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (pose === "pull") {
    return `<circle cx="160" cy="70" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M160 88 v70 M160 112 l-40 18 M160 112 l40 18 M120 130 v-36 M200 130 v-36 M160 158 l-20 40 M160 158 l20 40" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (pose === "hinge") {
    return `<circle cx="118" cy="92" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M132 104 l46 28 M178 132 l-8 58 M178 132 l36 40 M150 118 h40" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (pose === "arms") {
    return `<circle cx="160" cy="68" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M160 86 v78 M160 112 l-34 8 l-8 -34 M160 112 l34 8 l8 -34 M160 164 l-18 36 M160 164 l18 36" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (pose === "core") {
    return `<circle cx="92" cy="128" r="14" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M106 132 h78 l28 -22 M184 132 l24 28 M120 132 v28" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (pose === "cardio") {
    return `<circle cx="150" cy="64" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
      <path d="M150 82 l-8 46 l-28 40 M142 128 l34 18 l22 36 M128 100 l-30 16 M146 104 l36 -8" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
  }
  return `<circle cx="160" cy="68" r="16" fill="none" stroke="${stroke}" stroke-width="6"/>
    <path d="M160 86 v78 M160 112 h-36 M160 112 h36 M160 164 l-18 36 M160 164 l18 36" fill="none" stroke="${stroke}" stroke-width="6" stroke-linecap="round"/>`;
}

function escapeXml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function writeArt(row) {
  const info = meta[row.slug] ?? {};
  const color = MUSCLE_COLOR[row.muscleGroup] ?? "#334155";
  const pose = poseFor(row.slug, info.trainingCategory);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 320 200" role="img">
  <rect width="320" height="200" rx="18" fill="#0f172a"/>
  <rect x="12" y="12" width="296" height="176" rx="14" fill="#111827"/>
  ${figure(pose, color)}
  <text x="20" y="176" fill="#f8fafc" font-size="13" font-family="Arial, sans-serif">${escapeXml(row.name)}</text>
  <text x="20" y="28" fill="${color}" font-size="11" font-family="Arial, sans-serif">${escapeXml(row.equipment)} · ${escapeXml(info.movementPattern ?? row.muscleGroup)}</text>
</svg>`;
  writeFileSync(join(artDir, `${row.slug}.svg`), svg);
}

function remoteUrl(entry) {
  if (entry.kind === "catalog") return entry.path;
  if (entry.kind === "free") {
    return `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${entry.path}`;
  }
  return null;
}

async function download(url, dest) {
  if (existsSync(dest)) return true;
  const res = await fetch(url);
  if (!res.ok || !res.body) return false;
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
  return true;
}

async function main() {
  let photos = 0;
  let art = 0;
  let failed = 0;
  const assigned = {};
  for (const row of catalog) {
    const entry = map[row.slug] ?? { kind: "illustration" };
    const url = remoteUrl(entry);
    const photoPath = join(photoDir, `${row.slug}.jpg`);
    let ok = false;
    if (url) {
      try {
        ok = await download(url, photoPath);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      photos += 1;
      assigned[row.slug] = `/exercises/photos/${row.slug}.jpg`;
    } else {
      if (url) failed += 1;
      writeArt(row);
      art += 1;
      assigned[row.slug] = `/exercises/art/${row.slug}.svg`;
    }
  }
  writeFileSync(".tmp-catalog/exercise-image-assigned.json", JSON.stringify(assigned));
  console.log(JSON.stringify({ photos, art, failed, total: catalog.length }));
}

main();
