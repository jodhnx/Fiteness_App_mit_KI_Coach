/**
 * Recipe catalog entry — local NEXFORM DB + pluggable external sources.
 */

import type { FitnessRecipe } from "./types";
import { BREAKFAST_RECIPES } from "./breakfast";
import { LUNCH_RECIPES } from "./lunch";
import { DINNER_RECIPES } from "./dinner";
import { SNACK_RECIPES } from "./snacks";
import { EXTRA_RECIPES } from "./extra";
import { MEGA_RECIPES } from "./mega";
import { AUSTRIA_RECIPES } from "./austria";
import { EXPANSION_RECIPES } from "./expansion";
import { FOOD_PHOTO_POOL, resolveRecipeImageUrl } from "./images";
import { recipeTotalMinutes } from "./types";

export * from "./types";
export { resolveRecipeImageUrl, RECIPE_IMAGE_BY_ID } from "./images";

function withImages(list: FitnessRecipe[]): FitnessRecipe[] {
  const used = new Set<string>();
  return list.map((r) => {
    let imageUrl = resolveRecipeImageUrl(r.id, r.imageUrl, r.mealSlot) ?? undefined;
    if (imageUrl && used.has(imageUrl)) {
      imageUrl = FOOD_PHOTO_POOL.find((url) => !used.has(url)) ?? imageUrl;
    }
    if (imageUrl) used.add(imageUrl);
    return { ...r, imageUrl };
  });
}

export const FITNESS_RECIPES: FitnessRecipe[] = withImages([
  ...BREAKFAST_RECIPES,
  ...LUNCH_RECIPES,
  ...DINNER_RECIPES,
  ...SNACK_RECIPES,
  ...EXTRA_RECIPES,
  ...MEGA_RECIPES,
  ...AUSTRIA_RECIPES,
  ...EXPANSION_RECIPES,
]);

const byId = new Map(FITNESS_RECIPES.map((r) => [r.id, r]));

export function getFitnessRecipe(id: string): FitnessRecipe | undefined {
  return byId.get(id);
}

export function searchFitnessRecipes(
  query: string,
  filters: string[]
): FitnessRecipe[] {
  const q = query.trim().toLowerCase();
  return FITNESS_RECIPES.filter((r) => {
    if (q) {
      const hay =
        `${r.name} ${r.description} ${r.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (filters.length === 0) return true;
    return filters.every((f) => {
      if (f === "BREAKFAST" || f === "LUNCH" || f === "DINNER" || f === "SNACK") {
        return r.mealSlot === f;
      }
      if (f === "under-500") return r.calories < 500;
      if (f === "under-30") return recipeTotalMinutes(r) < 30;
      if (f === "high-calorie") return r.calories >= 600 || r.tags.includes("high-calorie");
      if (f === "high-carb") return r.carbsG >= 50 || r.tags.includes("high-carb");
      if (f === "low-carb") return r.carbsG <= 25 || r.tags.includes("low-carb");
      if (f === "low-fat") return r.fatG <= 10 || r.tags.includes("low-fat");
      return r.tags.includes(f as FitnessRecipe["tags"][number]);
    });
  });
}
