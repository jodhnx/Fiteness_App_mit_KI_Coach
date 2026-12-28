import fs from "node:fs";

const manifest = JSON.parse(
  fs.readFileSync("node_modules/@bryllim/workout-guide/manifest.json", "utf8")
);
const out = manifest.map((e) => ({
  id: e.id,
  slug: e.slug,
  name: e.name,
  equipment: e.equipment,
  primaryMuscle: e.primaryMuscle,
  secondaryMuscles: e.secondaryMuscles,
  exerciseType: e.exerciseType,
  isStretch: e.isStretch,
}));
fs.mkdirSync("tmp", { recursive: true });
fs.writeFileSync("tmp/workout-guide-names.json", JSON.stringify(out, null, 2));
console.log(out.length);
