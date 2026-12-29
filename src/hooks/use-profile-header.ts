"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getCached, setCached } from "@/lib/client-cache";
import { usePrefetchedProfile } from "@/components/providers/profile-data-provider";
import { HOME_DATA_CACHE_KEY, PROFILE_CACHE_KEY } from "@/lib/nutrition-sync";
import type { HomeDataPayload } from "@/lib/home-defaults";

type ProfileCache = {
  user?: { name?: string | null; image?: string | null };
};

function readHeaderFromCaches(): { name: string | null; image: string | null } {
  const home = getCached<HomeDataPayload>(HOME_DATA_CACHE_KEY, { allowStale: true });
  const profile = getCached<ProfileCache>(PROFILE_CACHE_KEY, { allowStale: true });
  return {
    name: home?.userName ?? profile?.user?.name ?? null,
    image: home?.userImage ?? profile?.user?.image ?? null,
  };
}

/**
 * Avatar/name from home + profile cache — no visible header flash on boot.
 * Avoids a full /api/profile round-trip when Home/bootstrap already have identity.
 */
export function useProfileHeader() {
  const { data: session, status } = useSession();
  const prefetched = usePrefetchedProfile();
  const [name, setName] = useState<string | null>(prefetched?.user?.name ?? null);
  const [image, setImage] = useState<string | null>(prefetched?.user?.image ?? null);

  useEffect(() => {
    const fromCache = readHeaderFromCaches();
    if (fromCache.name) setName(fromCache.name);
    if (fromCache.image != null) setImage(fromCache.image);
    if (fromCache.name) return;
    let cancelled = false;
    void fetch("/api/profile", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ProfileCache | null) => {
        if (cancelled || !data?.user?.name) return;
        setName(data.user.name);
        if (data.user.image !== undefined) setImage(data.user.image ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) return;

    const fromCache = readHeaderFromCaches();
    if (fromCache.name) setName(fromCache.name);
    if (fromCache.image != null) setImage(fromCache.image);

    if (prefetched?.user?.name) setName(prefetched.user.name);
    if (prefetched?.user?.image !== undefined) {
      setImage(prefetched.user.image ?? null);
    }

    const cached = getCached<ProfileCache>(PROFILE_CACHE_KEY);
    if (cached?.user) {
      if (cached.user.name) setName(cached.user.name);
      if (cached.user.image !== undefined) setImage(cached.user.image ?? null);
    }

    // Identity already known from boot/home — skip expensive full profile GET.
    const hasName =
      Boolean(fromCache.name) ||
      Boolean(prefetched?.user?.name) ||
      Boolean(cached?.user?.name);
    if (hasName) return;

    let cancelled = false;
    void fetch("/api/profile", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ProfileCache | null) => {
        if (cancelled || !data?.user) return;
        if (data.user.name) setName(data.user.name);
        setImage(data.user.image ?? null);
        const prev = getCached<Record<string, unknown>>(PROFILE_CACHE_KEY);
        setCached(
          PROFILE_CACHE_KEY,
          { ...prev, ...data, user: { ...(prev?.user as object), ...data.user } },
          900_000
        );
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [status, session?.user?.id, prefetched?.user?.name, prefetched?.user?.image]);

  return { name, image };
}
