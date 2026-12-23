"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getCached } from "@/lib/client-cache";
import { WORKOUT_ACTIVE_CACHE_KEY, WORKOUT_ACTIVE_EVENT } from "@/lib/workout-cache-sync";
import { readLiveRest, remainingRestSec } from "@/lib/live-rest-timer";
import { formatWorkoutClock } from "@/lib/workout-input";

type ActiveSession = { id: string; name?: string; startedAt?: string };

export function LiveWorkoutDock() {
  const pathname = usePathname();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [restLeft, setRestLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const read = () => {
      const cached = getCached<{ session: ActiveSession | null }>(WORKOUT_ACTIVE_CACHE_KEY, {
        allowStale: true,
      });
      setSession(cached?.session ?? null);
    };
    read();
    window.addEventListener(WORKOUT_ACTIVE_EVENT, read);
    return () => window.removeEventListener(WORKOUT_ACTIVE_EVENT, read);
  }, []);

  useEffect(() => {
    if (!session?.id) return;
    const tick = () => {
      const rest = readLiveRest(session.id);
      setRestLeft(rest ? remainingRestSec(rest, Date.now()) : 0);
      if (session.startedAt) {
        setElapsed(Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)));
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session?.id, session?.startedAt]);

  if (!session?.id || pathname?.includes("/workouts/live/")) return null;

  return (
    <Link
      href={`/workouts/live/${session.id}`}
      className="fixed inset-x-3 z-40 mx-auto flex min-h-12 max-w-lg items-center justify-between rounded-2xl border border-zinc-200 bg-white px-4 text-sm shadow-lg dark:border-white/10 dark:bg-zinc-900"
      style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <span className="truncate font-semibold text-zinc-900 dark:text-white">
        {session.name ?? "Training"} · Fortsetzen
      </span>
      <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
        {restLeft > 0 ? `Pause ${formatWorkoutClock(restLeft)}` : formatWorkoutClock(elapsed)}
      </span>
    </Link>
  );
}
