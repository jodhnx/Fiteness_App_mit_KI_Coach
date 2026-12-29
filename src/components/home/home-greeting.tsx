"use client";

import { memo } from "react";
import { NutritionStreakBadge } from "@/components/nutrition/nutrition-streak-badge";

function greetingPart(): string {
  const h = new Date().getHours();
  if (h < 12) return "Morgen";
  if (h < 18) return "Tag";
  return "Abend";
}

/** Compact greeting — avatar lives only in the centered app header. */
export const HomeGreeting = memo(function HomeGreeting({
  name,
  streakDays = null,
  streakPendingToday = false,
}: {
  name?: string | null;
  /** @deprecated unused — avatar is only in Header */
  image?: string | null;
  streakDays?: number | null;
  streakPendingToday?: boolean;
  /** @deprecated unused — kept for call-site compatibility */
  cue?: string | null;
}) {
  const part = greetingPart();
  const first = name?.trim()?.split(/\s+/)[0];

  return (
    <div className="pb-0.5 pt-0">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
        Guten {part}
      </p>
      <h1 className="mt-1 truncate text-[1.55rem] font-bold leading-[1.15] tracking-tight text-zinc-900 dark:text-white">
        {first ? first : "Willkommen zurück"}
      </h1>
      {streakDays != null && streakDays > 0 ? (
        <p className="mt-1.5">
          <NutritionStreakBadge days={streakDays} pendingToday={streakPendingToday} />
          {streakDays >= 2 && !streakPendingToday ? (
            <span className="ml-2 text-[12px] font-medium text-zinc-500">Stark!</span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
});
