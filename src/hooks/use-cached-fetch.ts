"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchCached,
  getCached,
  invalidateCache,
  isCacheStale,
  refreshCached,
} from "@/lib/client-cache";
import { fetchWithTimeout, FetchTimeoutError } from "@/lib/fetch-with-timeout";

const DEFAULT_TIMEOUT_MS = 8000;

export function useCachedFetch<T>(
  key: string,
  url: string,
  ttlMs = 60_000,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  options?: { revalidateOnMount?: boolean; staleRatio?: number; cacheOnly?: boolean }
) {
  const revalidateOnMount = options?.revalidateOnMount ?? false;
  const cacheOnly = options?.cacheOnly ?? false;
  const staleRatio = options?.staleRatio ?? 0.9;
  const [data, setData] = useState<T | null>(() =>
    getCached<T>(key, { allowStale: true })
  );
  const [loading, setLoading] = useState(
    () => getCached<T>(key, { allowStale: true }) === null
  );
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const mounted = useRef(true);

  const fetcher = useCallback(async (): Promise<T> => {
    const res = await fetchWithTimeout(
      url,
      { credentials: "same-origin", cache: "no-store" },
      timeoutMs
    );
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        typeof body === "object" && body && "error" in body
          ? String((body as { error: string }).error)
          : `Laden fehlgeschlagen (${res.status})`;
      throw new Error(msg);
    }
    if (
      typeof body === "object" &&
      body &&
      "error" in body &&
      !("calorieTarget" in body) &&
      !("caloriesIntake" in body) &&
      !("dashboard" in body) &&
      !("activities" in body) &&
      !("nutrition" in body) &&
      !("totalXP" in body) &&
      !("achievements" in body) &&
      !("summary" in body)
    ) {
      throw new Error(String((body as { error: string }).error));
    }
    return body as T;
  }, [url, timeoutMs]);

  const load = useCallback(
    async (opts?: { invalidate?: boolean }) => {
      if (opts?.invalidate) invalidateCache(key);
      setLoading(true);
      setError(null);
      setTimedOut(false);

      try {
        const json = await fetchCached(key, fetcher, ttlMs);
        if (mounted.current) {
          setData(json);
          setError(null);
          setTimedOut(false);
        }
      } catch (e) {
        if (process.env.NODE_ENV === "development") {
          console.error(`[useCachedFetch] ${key}`, e);
        }
        if (!mounted.current) return;
        // Hydrate / another writer may have filled the cache while we waited.
        const recovered = getCached<T>(key, { allowStale: true });
        if (recovered) {
          setData(recovered);
          setError(null);
          setTimedOut(false);
          return;
        }
        if (e instanceof FetchTimeoutError) {
          setTimedOut(true);
          setError(e.message);
        } else {
          setError(e instanceof Error ? e.message : "Fehler beim Laden");
        }
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [key, fetcher, ttlMs]
  );

  const reload = useCallback(() => load({ invalidate: true }), [load]);

  useEffect(() => {
    mounted.current = true;
    const hit = getCached<T>(key, { allowStale: !cacheOnly });

    if (hit !== null) {
      setData(hit);
      setLoading(false);
      // Cache-first: always paint immediately; refresh in background when stale
      // (or when caller forces revalidateOnMount even for near-fresh entries).
      const shouldRefresh =
        !cacheOnly &&
        (revalidateOnMount || isCacheStale(key, staleRatio));
      if (shouldRefresh) {
        refreshCached(
          key,
          fetcher,
          ttlMs,
          (fresh) => {
            if (mounted.current) setData(fresh);
          },
          () => {
            /* keep stale data on background failure */
          }
        );
      }
      return () => {
        mounted.current = false;
      };
    }

    if (cacheOnly) {
      setLoading(false);
      return () => {
        mounted.current = false;
      };
    }

    void load();
    return () => {
      mounted.current = false;
    };
  }, [key, load, revalidateOnMount, staleRatio, fetcher, ttlMs, cacheOnly]);

  return { data, loading, error, timedOut, reload };
}
