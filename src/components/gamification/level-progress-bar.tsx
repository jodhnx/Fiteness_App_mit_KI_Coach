"use client";

import { cn } from "@/lib/utils";

type Props = {
  level: number;
  totalXP: number;
  progressPercent: number;
  xpToNext: number;
  rankTitle?: string;
  masteryRank?: number;
  className?: string;
  compact?: boolean;
};

export function LevelProgressBar({
  level,
  totalXP,
  progressPercent,
  xpToNext,
  rankTitle,
  masteryRank = 0,
  className,
  compact,
}: Props) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-zinc-900 dark:text-white">
          Level {level}
          {rankTitle ? (
            <span className="ml-2 font-medium text-accent">{rankTitle}</span>
          ) : null}
          {!compact && (
            <span className="text-zinc-500 font-normal ml-2">{totalXP.toLocaleString("de-DE")} XP</span>
          )}
        </span>
        <span className="text-zinc-500 text-xs">
          {level < 100
            ? xpToNext > 0
              ? `${xpToNext.toLocaleString("de-DE")} XP bis Level ${level + 1}`
              : "Max"
            : masteryRank > 0
              ? `Meisterschaft ${masteryRank} · ${xpToNext.toLocaleString("de-DE")} XP`
              : `${xpToNext.toLocaleString("de-DE")} XP bis Meisterschaft 1`}
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-zinc-200 overflow-hidden dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-sky-500 dark:from-cyan-500 dark:to-violet-500 transition-[width] duration-200 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}
