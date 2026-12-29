"use client";

import { useEffect, useState } from "react";
import { cardioDisplayLabel, cardioEmoji } from "@/lib/cardio/cardio-types";
import { HOME_DATA_EVENT } from "@/lib/nutrition-sync";
import type { EnduranceActivityType } from "@prisma/client";

type CardioRow = {
  id: string;
  type: EnduranceActivityType;
  durationSec: number;
  distanceM: number | null;
  caloriesBurned: number | null;
  notes: string | null;
};

export function NutritionDayCardio({ day }: { day: string }) {
  const [rows, setRows] = useState<CardioRow[] | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      void fetch(`/api/activities?day=${encodeURIComponent(day)}`, {
        credentials: "include",
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { activities?: CardioRow[] } | null) => {
          if (active) setRows(Array.isArray(data?.activities) ? data.activities : []);
        })
        .catch(() => {
          if (active) setRows([]);
        });
    };
    load();
    window.addEventListener(HOME_DATA_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(HOME_DATA_EVENT, load);
    };
  }, [day]);

  if (!rows || rows.length === 0) return null;

  const kcalRows = rows.filter((r) => r.caloriesBurned != null && r.caloriesBurned > 0);
  const totalKcal = kcalRows.reduce((s, r) => s + (r.caloriesBurned ?? 0), 0);

  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
        Cardio & Aktivitäten
      </p>
      <ul className="mt-2 space-y-2">
        {rows.map((row) => (
          <li key={row.id} className="text-sm text-zinc-800 dark:text-zinc-100">
            <p>
              {cardioEmoji(row.type, row.notes)} {cardioDisplayLabel(row.type, row.notes)}
            </p>
            <p className="text-xs tabular-nums text-zinc-500">
              {Math.max(1, Math.round(row.durationSec / 60))} min
              {row.distanceM != null && row.distanceM > 0
                ? ` · ${(row.distanceM / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} km`
                : ""}
              {row.caloriesBurned != null && row.caloriesBurned > 0
                ? ` · ${row.caloriesBurned} kcal`
                : ""}
            </p>
          </li>
        ))}
      </ul>
      {kcalRows.length > 0 ? (
        <p className="mt-2 text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
          Cardio-Kalorien {kcalRows.length === rows.length ? totalKcal : `${totalKcal} (nur erfasste Werte)`} kcal
        </p>
      ) : null}
    </section>
  );
}
