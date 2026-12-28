"use client";

import { useEffect, useState } from "react";
import { getCached } from "@/lib/client-cache";
import {
  HOME_DATA_CACHE_KEY,
  HOME_DATA_EVENT,
  NUTRITION_DASHBOARD_CACHE_KEY,
  PROFILE_CACHE_KEY,
} from "@/lib/nutrition-sync";
import {
  createEmptyHomeData,
  normalizeHomeData,
  type HomeDataPayload,
} from "@/lib/home-defaults";
import { nutritionDashboardToHomeMacros } from "@/lib/nutrition-to-home";
import { buildHomeCoachFromNutrition } from "@/lib/nutrition-coach";
import type { NutritionDashboardPayload } from "@/lib/nutrition-defaults";
import {
  createEmptyNutritionDashboard,
  isValidDashboardPayload,
} from "@/lib/nutrition-defaults";
import { resolveNutritionDashboardForBoot, nutritionShellFromProfile } from "@/lib/nutrition-day-rollover";
import type { ProfileServerPrefetch } from "@/lib/profile-prefetch";
import { commitHomeIntelligenceRefresh } from "@/lib/intelligence/client-refresh";
import { resolveNutritionStreakDisplay } from "@/lib/nutrition-streak-display";

function hasClientIntelligenceLayers(home: HomeDataPayload): boolean {
  return Boolean(home.intelligence?.generatedAt);
}

function mergeHomeWithNutrition(
  home: HomeDataPayload,
  nutrition: NutritionDashboardPayload
): HomeDataPayload {
  const safe = isValidDashboardPayload(nutrition)
    ? nutrition
    : createEmptyNutritionDashboard();
  return commitHomeIntelligenceRefresh(
    normalizeHomeData({
      ...home,
      ...nutritionDashboardToHomeMacros(safe),
      nutrition: safe,
      coach: buildHomeCoachFromNutrition(safe),
    }),
    { nutrition: safe }
  );
}

function resolveBootHome(): HomeDataPayload {
  const cached = getCached<HomeDataPayload>(HOME_DATA_CACHE_KEY, { allowStale: true });
  const nutritionRaw =
    getCached<NutritionDashboardPayload>(NUTRITION_DASHBOARD_CACHE_KEY, {
      allowStale: true,
    }) ??
    (cached?.nutrition && isValidDashboardPayload(cached.nutrition)
      ? cached.nutrition
      : null);
  const profile = getCached<ProfileServerPrefetch>(PROFILE_CACHE_KEY, { allowStale: true });
  const nutrition =
    resolveNutritionDashboardForBoot(nutritionRaw) ??
    nutritionShellFromProfile(profile);

  const base = normalizeHomeData(cached ?? createEmptyHomeData());
  const withIdentity = normalizeHomeData({
    ...base,
    userName: base.userName ?? profile?.user?.name ?? null,
    userImage: base.userImage ?? profile?.user?.image ?? null,
    weightKg: base.weightKg ?? profile?.profile?.weightKg ?? null,
    nutritionStreak: resolveNutritionStreakDisplay(base.nutritionStreak) ?? null,
  });

  if (nutrition) {
    const burned = withIdentity.healthToday?.caloriesBurned ?? 0;
    const nutritionWithBurn =
      (nutrition.exerciseBurned?.calories ?? 0) > 0 || burned <= 0
        ? nutrition
        : {
            ...nutrition,
            exerciseBurned: { calories: burned, estimated: false },
            remaining: {
              ...nutrition.remaining,
              calories: Math.max(
                0,
                (nutrition.targets?.calories ?? 0) - (nutrition.consumed?.calories ?? 0) + burned
              ),
            },
          };
    const macroSlice = nutritionDashboardToHomeMacros(nutritionWithBurn);
    const merged = normalizeHomeData({
      ...withIdentity,
      ...macroSlice,
      nutrition: nutritionWithBurn,
      coach: buildHomeCoachFromNutrition(nutritionWithBurn),
    });
    if (hasClientIntelligenceLayers(merged)) {
      return merged;
    }
    const emptyShell =
      (merged.calorieTarget ?? 0) <= 0 && !merged.nextWorkout;
    if (emptyShell) return merged;
    return mergeHomeWithNutrition(withIdentity, nutritionWithBurn);
  }

  if (hasClientIntelligenceLayers(withIdentity)) {
    return withIdentity;
  }
  const emptyShell =
    (withIdentity.calorieTarget ?? 0) <= 0 && !withIdentity.nextWorkout;
  if (emptyShell) return withIdentity;
  return commitHomeIntelligenceRefresh(withIdentity);
}

/**
 * Home reads boot cache + live events only — never triggers /api/home on mount.
 * Background refresh is owned by initializeApp / enrichHomeInBackground.
 */
export function useBootHomeData(): HomeDataPayload {
  const [home, setHome] = useState<HomeDataPayload>(() => resolveBootHome());

  useEffect(() => {
    const onHome = (e: Event) => {
      const detail = (e as CustomEvent<HomeDataPayload>).detail;
      if (detail) {
        const next = normalizeHomeData(detail);
        setHome({
          ...next,
          nutritionStreak: resolveNutritionStreakDisplay(next.nutritionStreak),
        });
      }
    };

    window.addEventListener(HOME_DATA_EVENT, onHome);
    return () => {
      window.removeEventListener(HOME_DATA_EVENT, onHome);
    };
  }, []);

  return home;
}
