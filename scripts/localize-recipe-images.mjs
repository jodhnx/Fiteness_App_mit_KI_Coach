import fs from "node:fs";

const src = fs.readFileSync("src/data/recipes/images.ts", "utf8");
const ids = [...src.matchAll(/photo-[a-z0-9-]+/gi)].map((m) => m[0]);
const unique = [...new Set(ids)];
fs.mkdirSync("public/recipes/stock", { recursive: true });

let ok = 0;
let fail = 0;
for (const id of unique) {
  const file = `public/recipes/stock/${id}.jpg`;
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) {
    ok++;
    continue;
  }
  const url = `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=75`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.error("FAIL", id, res.status);
      fail++;
      continue;
    }
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    ok++;
  } catch (error) {
    console.error("FAIL", id, error);
    fail++;
  }
}

let next = src.replace(
  /function u\(photoPath: string\) \{\r?\n  return `https:\/\/images\.unsplash\.com\/\$\{photoPath\}\?\$\{q\}`;\r?\n\}/,
  `function u(photoPath: string) {\n  return \`/recipes/stock/\${photoPath}.jpg\`;\n}`
);
next = next.replace(/https:\/\/images\.unsplash\.com\/(photo-[a-z0-9-]+)[^"'`]*/gi, "/recipes/stock/$1.jpg");
fs.writeFileSync("src/data/recipes/images.ts", next);
console.log(JSON.stringify({ unique: unique.length, ok, fail }));
if (fail > 0) process.exitCode = 1;
