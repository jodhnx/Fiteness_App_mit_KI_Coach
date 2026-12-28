import fs from "node:fs";
import { FITNESS_RECIPES } from "../src/data/recipes/index.ts";

let missing = 0;
let remote = 0;
for (const recipe of FITNESS_RECIPES) {
  const url = recipe.imageUrl ?? "";
  if (!url) {
    missing++;
    console.log("MISSING", recipe.id, recipe.name);
    continue;
  }
  if (url.startsWith("http")) {
    remote++;
    console.log("REMOTE", recipe.id, url);
    continue;
  }
  const file = `public${url}`;
  if (!fs.existsSync(file)) {
    missing++;
    console.log("NOFILE", recipe.id, url);
  }
}
console.log(JSON.stringify({ recipes: FITNESS_RECIPES.length, missing, remote }));
if (missing || remote) process.exit(1);
