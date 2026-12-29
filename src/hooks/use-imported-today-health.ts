"use client";

import { useEffect, useState } from "react";
import { nutritionDayKey } from "@/lib/nutrition-day";
import { WEARABLE_REFRESH_EVENT } from "@/lib/wearables/day-client";

type ImportedToday = {
  steps: number | null;
  activeCalories: number | null;
};

/** Same Apple-Health day values as Geräte — overlays stale Home cache. */
export function useImportedTodayHealth(): ImportedToday {
  const [value, setValue] = useState<ImportedToday>({ steps: null, activeCalories: null });

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      const day = nutritionDayKey();
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      void fetch(
        `/api/wearables/day?day=${encodeURIComponent(day)}&timeZone=${encodeURIComponent(timeZone)}`,
        { credentials: "include", cache: "no-store" }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { steps?: { value?: number | null }; activeEnergy?: { value?: number | null } } | null) => {
          if (cancelled || !data) return;
          const steps = data.steps?.value;
          const energy = data.activeEnergy?.value;
          setValue({
            steps: typeof steps === "number" && steps > 0 ? Math.round(steps) : null,
            activeCalories: typeof energy === "number" && energy > 0 ? Math.round(energy) : null,
          });
        })
        .catch(() => {});
    };
    load();
    window.addEventListener(WEARABLE_REFRESH_EVENT, load);
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener(WEARABLE_REFRESH_EVENT, load);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return value;
}
