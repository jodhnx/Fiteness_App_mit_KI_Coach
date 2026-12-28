import { FITNESS_RECIPES } from "../src/data/recipes";
import { RECIPE_IMAGE_BY_ID } from "../src/data/recipes/images";

const recipes = FITNESS_RECIPES;
const missingDedicated: string[] = [];
const missingAny: string[] = [];
const urlCounts = new Map<string, number>();

for (const recipe of recipes) {
  const dedicated = RECIPE_IMAGE_BY_ID[recipe.id];
  const url = recipe.imageUrl ?? dedicated ?? null;
  if (!dedicated) missingDedicated.push(recipe.id);
  if (!url) missingAny.push(recipe.id);
  if (url) urlCounts.set(url, (urlCounts.get(url) ?? 0) + 1);
}

const duplicated = [...urlCounts.entries()].filter(([, count]) => count > 1);

console.log(`recipes=${recipes.length}`);
console.log(`withImage=${recipes.length - missingAny.length}`);
console.log(`dedicated=${recipes.length - missingDedicated.length}`);
console.log(`missingDedicated=${missingDedicated.length}`);
console.log(`missingAny=${missingAny.length}`);
console.log(`sharedUrls=${duplicated.length}`);
if (missingDedicated.length) {
  console.log("missingDedicatedIds=" + missingDedicated.slice(0, 40).join(","));
}
