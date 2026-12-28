import fs from "node:fs";

const catalog = JSON.parse(fs.readFileSync("src/data/workout-guide-catalog.json", "utf8"));
const names = JSON.parse(fs.readFileSync("src/data/workout-guide-names-de.json", "utf8"));
const pngs = fs.readdirSync("public/exercises/workout-guide", { withFileTypes: true }).filter((d) => d.isDirectory());

const missingFrames = [];
for (const ex of catalog) {
  for (const frame of [1, 2, 3]) {
    const file = `public/exercises/workout-guide/${ex.slug}/frame-${frame}.png`;
    if (!fs.existsSync(file)) missingFrames.push(file);
  }
}

const german = catalog.filter((ex) => names[ex.slug] && ex.name === names[ex.slug]).length;
const uniqueSlugs = new Set(catalog.map((ex) => ex.slug)).size;
const bench = catalog.find((ex) => ex.slug === "bench-press");

const ok =
  catalog.length === 302 &&
  uniqueSlugs === 302 &&
  pngs.length === 302 &&
  missingFrames.length === 0 &&
  german === 302 &&
  bench?.name === "Bankdrücken";

console.log(
  JSON.stringify({
    catalog: catalog.length,
    uniqueSlugs,
    illustrationDirs: pngs.length,
    missingFrames: missingFrames.length,
    german,
    bench: bench?.name ?? null,
    ok,
  })
);
if (!ok) process.exit(1);
