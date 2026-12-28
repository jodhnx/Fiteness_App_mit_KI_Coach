"use client";

import { useCachedFetch } from "@/hooks/use-cached-fetch";
import { cn } from "@/lib/utils";
import type { WeeklyMission } from "@/lib/weekly-missions";

export function WeeklyMissionsPanel() {
  const { data } = useCachedFetch<{ missions: WeeklyMission[] }>(
    "weekly-missions",
    "/api/gamification/weekly-missions",
    120_000,
    6_000,
    { revalidateOnMount: false, staleRatio: 0.9 }
  );
  const missions = data?.missions ?? [];
  if (missions.length === 0) return null;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 shadow-sm dark:border-white/[0.08] dark:bg-white/[0.02] dark:shadow-none">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Wochenmissionen</h2>
        <p className="text-xs text-zinc-500 mt-0.5">Wechseln jede Woche und bleiben ohne Smartwatch machbar.</p>
      </div>
      <ul className="space-y-2">
        {missions.map((mission) => {
          const pct = Math.min(100, Math.round((mission.progress / Math.max(1, mission.target)) * 100));
          return (
            <li key={mission.id} className="rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-zinc-900 dark:text-white">{mission.title}</p>
                <p className="text-xs tabular-nums text-zinc-500">
                  {mission.progress}/{mission.target}
                </p>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{mission.description}</p>
              <div className="mt-2 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={cn("h-full rounded-full", mission.completed ? "bg-emerald-500" : "bg-accent")}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
