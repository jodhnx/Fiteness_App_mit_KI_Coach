"use client";

import { useEffect, useRef, useState } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import {
  EXERCISE_CATALOG_CACHE_KEY,
  filterExerciseCatalog,
  readExerciseCatalogCache,
  writeExerciseCatalogCache,
} from "@/lib/exercise-catalog-cache";
import { isCacheStale } from "@/lib/client-cache";

export type LibraryExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  difficulty: string;
  equipment: string;
  ratingAvg: number | null;
  popularity: number;
  slug?: string | null;
  imageUrl?: string | null;
  description?: string;
  instructions?: string;
};

type Options = {
  limit?: number;
  enabled?: boolean;
  debounceMs?: number;
  compact?: boolean;
};

export function useExerciseLibrarySearch(
  search: string,
  filters: { muscle?: string; equipment?: string; difficulty?: string },
  options: Options = {}
) {
  const { limit = 400, enabled = true, debounceMs = 150, compact = false } = options;
  const debouncedQ = useDebounce(search.trim(), debounceMs);
  const cachedCatalog = typeof window !== "undefined" ? readExerciseCatalogCache() : null;
  const [exercises, setExercises] = useState<LibraryExercise[]>(() =>
    cachedCatalog
      ? filterExerciseCatalog(cachedCatalog.exercises, search, filters).slice(0, limit)
      : []
  );
  const [loading, setLoading] = useState(() => enabled && !cachedCatalog);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(cachedCatalog?.total ?? 0);
  const [libraryCount, setLibraryCount] = useState(cachedCatalog?.libraryCount ?? 0);
  const [seeding, setSeeding] = useState(false);
  const loadingMore = false;
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const liveQ = search.trim().toLowerCase();
    const cached = readExerciseCatalogCache();
    if (cached?.exercises.length) {
      setExercises(filterExerciseCatalog(cached.exercises, liveQ, filters).slice(0, limit));
      return;
    }
    if (liveQ) {
      setExercises((prev) =>
        prev.filter((exercise) => exercise.name.toLowerCase().includes(liveQ))
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, search, limit]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    const cached = readExerciseCatalogCache();
    if (cached?.exercises.length) {
      const filtered = filterExerciseCatalog(cached.exercises, debouncedQ, filters);
      setExercises(filtered.slice(0, limit));
      setTotal(filtered.length);
      setLibraryCount(cached.libraryCount);
      setLoading(false);
      setError(null);
      if (!isCacheStale(EXERCISE_CATALOG_CACHE_KEY, 0.9)) {
        return () => controller.abort();
      }
    } else {
      setLoading(true);
      setError(null);
    }

    const params = new URLSearchParams({
      limit: String(Math.max(limit, 400)),
      sort: debouncedQ ? "name" : "popularity",
    });
    if (compact) params.set("compact", "1");

    fetch(`/api/exercises?${params}`, {
      signal: controller.signal,
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg =
            (data as { error?: string }).error ??
            (res.status === 403
              ? "Bitte Onboarding abschließen"
              : `Übungen nicht geladen (${res.status})`);
          throw new Error(msg);
        }
        const list = (data.exercises ?? []) as LibraryExercise[];
        if (list.length === 0) {
          throw new Error("Übungen nicht geladen");
        }
        const count = (data as { libraryCount?: number }).libraryCount ?? list.length;
        writeExerciseCatalogCache({
          exercises: list,
          total: (data as { total?: number }).total ?? list.length,
          libraryCount: count,
        });
        if (requestId !== requestIdRef.current) return;
        const filtered = filterExerciseCatalog(list, debouncedQ, filters);
        setLibraryCount(count);
        setSeeding(count > 0 && count < 50);
        setExercises(filtered.slice(0, limit));
        setTotal(filtered.length);
        setError(null);
      })
      .catch((e) => {
        if (e instanceof Error && e.name === "AbortError") return;
        if (requestId !== requestIdRef.current) return;
        const cached = readExerciseCatalogCache();
        if (cached?.exercises.length) {
          setExercises(filterExerciseCatalog(cached.exercises, debouncedQ, filters).slice(0, limit));
          setError(null);
          return;
        }
        setError(e instanceof Error ? e.message : "Suche fehlgeschlagen");
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        if (requestId !== requestIdRef.current) return;
        setLoading(false);
      });

    return () => controller.abort();
    // Filter object identity changes every render; primitive fields are the real inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, filters.muscle, filters.equipment, filters.difficulty, limit, enabled, compact]);

  const loadMore = () => {
    if (!enabled || loading || loadingMore || exercises.length >= total) return;
    const cached = readExerciseCatalogCache();
    if (!cached) return;
    const filtered = filterExerciseCatalog(cached.exercises, debouncedQ, filters);
    setExercises(filtered.slice(0, exercises.length + limit));
    setTotal(filtered.length);
  };

  return {
    exercises,
    loading,
    loadingMore,
    error,
    total,
    libraryCount,
    seeding,
    debouncedQ,
    loadMore,
    hasMore: exercises.length < total,
  };
}
