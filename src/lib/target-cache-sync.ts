import { getCached, setCached } from "@/lib/client-cache";
import {
  HOME_DATA_CACHE_KEY,
  HOME_DATA_EVENT,
  NUTRITION_DASHBOARD_CACHE_KEY,
  PROFILE_CACHE_KEY,
  publishNutritionDashboard,
} from "@/lib/nutrition-sync";
import {
  isValidDashboardPayload,
  type NutritionDashboardPayload,
} from "@/lib/nutrition-defaults";
import { computeNutritionRemaining } from "@/lib/nutrition-display";
import { nutritionDayKey } from "@/lib/nutrition-day";
import type { HomeDataPayload } from "@/lib/home-defaults";

export function applyCalculatedTargetsToCaches(calculations: {
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fiberTargetG?: number;
}): void {
  if (typeof window === "undefined") return;
  if (!(calculations.calorieTarget > 0)) return;

  const prevDash = getCached<NutritionDashboardPayload>(NUTRITION_DASHBOARD_CACHE_KEY, {
    allowStale: true,
  });
  if (prevDash && isValidDashboardPayload(prevDash)) {
    const targets = {
      ...prevDash.targets,
      calories: calculations.calorieTarget,
      proteinG: calculations.proteinTargetG,
      carbsG: calculations.carbsTargetG,
      fatG: calculations.fatTargetG,
      fiberG: calculations.fiberTargetG ?? prevDash.targets.fiberG,
    };
    publishNutritionDashboard({
      ...prevDash,
      date: nutritionDayKey(),
      profileComplete: true,
      targets,
      remaining: computeNutritionRemaining({
        targets,
        consumed: prevDash.consumed,
        exerciseBurned: prevDash.exerciseBurned,
        calorieMode: prevDash.calorieMode,
      }),
    });
  }

  const home = getCached<HomeDataPayload>(HOME_DATA_CACHE_KEY, { allowStale: true });
  if (home) {
    const consumed = home.caloriesIntake ?? 0;
    const nextHome = {
      ...home,
      calorieTarget: calculations.calorieTarget,
      caloriesRemaining: Math.max(0, calculations.calorieTarget - consumed),
      nutrition: home.nutrition
        ? {
            ...home.nutrition,
            targets: {
              ...home.nutrition.targets,
              calories: calculations.calorieTarget,
              proteinG: calculations.proteinTargetG,
              carbsG: calculations.carbsTargetG,
              fatG: calculations.fatTargetG,
            },
          }
        : home.nutrition,
    };
    setCached(HOME_DATA_CACHE_KEY, nextHome, 900_000);
    window.dispatchEvent(new CustomEvent(HOME_DATA_EVENT, { detail: nextHome }));
  }

  const profile = getCached<Record<string, unknown>>(PROFILE_CACHE_KEY, { allowStale: true });
  if (profile) {
    setCached(
      PROFILE_CACHE_KEY,
      {
        ...profile,
        calculations,
      },
      120_000
    );
  }
}
