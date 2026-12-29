import { getCached, setCached } from "@/lib/client-cache";
import type { LibraryExercise } from "@/hooks/use-exercise-library-search";
import { normalizeCatalogText } from "@/lib/catalog-search";

export const EXERCISE_CATALOG_CACHE_KEY = "exercise-catalog-all";
const TTL_MS = 7 * 24 * 60 * 60_000;

export type ExerciseCatalogCache = {
  exercises: LibraryExercise[];
  total: number;
  libraryCount: number;
};

export function readExerciseCatalogCache(): ExerciseCatalogCache | null {
  return getCached<ExerciseCatalogCache>(EXERCISE_CATALOG_CACHE_KEY, { allowStale: true });
}

export function writeExerciseCatalogCache(next: ExerciseCatalogCache) {
  if (!next.exercises.length) return;
  setCached(EXERCISE_CATALOG_CACHE_KEY, next, TTL_MS);
}

export function filterExerciseCatalog(
  rows: LibraryExercise[],
  search: string,
  filters: { muscle?: string; equipment?: string; difficulty?: string }
): LibraryExercise[] {
  const q = normalizeCatalogText(search);
  return rows.filter((ex) => {
    if (filters.muscle && ex.muscleGroup !== filters.muscle) return false;
    if (filters.equipment && ex.equipment !== filters.equipment) return false;
    if (filters.difficulty && ex.difficulty !== filters.difficulty) return false;
    if (!q) return true;
    const name = normalizeCatalogText(ex.name);
    const slug = normalizeCatalogText(ex.slug ?? "");
    return name.includes(q) || slug.includes(q);
  });
}
