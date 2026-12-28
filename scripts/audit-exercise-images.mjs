import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "public", "exercises");
if (!existsSync(root)) {
  console.error("public/exercises fehlt");
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else if (/\.(webp|png|jpe?g|svg)$/i.test(entry.name)) out.push(path);
  }
  return out;
}

const files = walk(root);
const photos = files.filter((file) => /\.(webp|png|jpe?g)$/i.test(file)).length;
const art = files.filter((file) => file.endsWith(".svg")).length;
console.log(`exerciseImageFiles=${files.length}`);
console.log(`photos=${photos}`);
console.log(`illustrations=${art}`);
