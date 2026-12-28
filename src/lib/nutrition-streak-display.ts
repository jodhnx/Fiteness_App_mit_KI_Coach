import { nutritionDayKey } from "@/lib/nutrition-day";

export type NutritionStreakDisplay = {
  currentDays: number;
  longestDays?: number;
  pendingToday?: boolean;
  lastTrackedAt?: string | null;
};

function ymdFromTrackedAt(raw: string): string | null {
  const slice = raw.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(slice) ? slice : null;
}

function calendarGapDays(later: string, earlier: string): number {
  const a = Date.UTC(Number(later.slice(0, 4)), Number(later.slice(5, 7)) - 1, Number(later.slice(8, 10)));
  const b = Date.UTC(Number(earlier.slice(0, 4)), Number(earlier.slice(5, 7)) - 1, Number(earlier.slice(8, 10)));
  return Math.round((a - b) / 86_400_000);
}

/** Recompute visible streak from last tracked day so overnight cache cannot flash an old count. */
export function resolveNutritionStreakDisplay(
  streak: NutritionStreakDisplay | null | undefined,
  todayYmd = nutritionDayKey()
): NutritionStreakDisplay | null {
  if (!streak) return null;
  const lastYmd = streak.lastTrackedAt ? ymdFromTrackedAt(streak.lastTrackedAt) : null;
  if (!lastYmd) {
    return {
      currentDays: streak.currentDays,
      longestDays: streak.longestDays,
      pendingToday: Boolean(streak.pendingToday),
      lastTrackedAt: streak.lastTrackedAt ?? null,
    };
  }
  const gap = calendarGapDays(todayYmd, lastYmd);
  if (gap > 1) {
    return {
      currentDays: 0,
      longestDays: streak.longestDays,
      pendingToday: false,
      lastTrackedAt: streak.lastTrackedAt,
    };
  }
  return {
    currentDays: streak.currentDays,
    longestDays: streak.longestDays,
    pendingToday: gap === 1 && streak.currentDays > 0,
    lastTrackedAt: streak.lastTrackedAt,
  };
}
