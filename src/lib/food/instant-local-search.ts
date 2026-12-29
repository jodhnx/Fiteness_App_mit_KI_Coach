import type { FoodSearchResponse } from "@/lib/food/food-product-types";
import { rankFoodSearchResults } from "@/lib/food/food-search-rank";

/** Instant client hits from the bundled catalog — no network. */
export async function instantLocalFoodSearch(
  query: string,
  limit = 24
): Promise<FoodSearchResponse | null> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return null;
  const { searchFoodCatalog } = await import("@/data/food-catalog");
  const products = rankFoodSearchResults(searchFoodCatalog(trimmed, limit), trimmed);
  if (products.length === 0) return null;
  return {
    products,
    suggestions: [],
    query: trimmed,
    source: "local",
    offAvailable: true,
    localCount: products.length,
    offCount: 0,
  };
}
