"use client";

import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  days: number;
  pendingToday?: boolean;
  className?: string;
};

export function NutritionStreakBadge({ days, pendingToday = false, className }: Props) {
  if (days <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums",
        pendingToday ? "text-zinc-400" : "text-amber-600 dark:text-amber-400",
        className
      )}
    >
      <Flame
        className={cn("h-3.5 w-3.5", pendingToday ? "text-zinc-400" : "text-orange-500")}
        aria-hidden
      />
      {days} {days === 1 ? "Tag" : "Tage"}
    </span>
  );
}
