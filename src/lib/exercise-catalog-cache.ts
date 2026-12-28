import { getCached, setCached } from "@/lib/client-cache";
import type { LibraryExercise } from "@/hooks/use-exercise-library-search";

export const EXERCISE_CATALOG_CACHE_KEY = "exercise-catalog-all";
const TTL_MS = 10 * 60_000;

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
  const q = search.trim().toLowerCase();
  return rows.filter((ex) => {
    if (filters.muscle && ex.muscleGroup !== filters.muscle) return false;
    if (filters.equipment && ex.equipment !== filters.equipment) return false;
    if (filters.difficulty && ex.difficulty !== filters.difficulty) return false;
    if (q && !ex.name.toLowerCase().includes(q) && !(ex.slug ?? "").toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}
