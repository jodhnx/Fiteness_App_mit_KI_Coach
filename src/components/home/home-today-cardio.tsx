"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cardioDisplayLabel, cardioEmoji } from "@/lib/cardio/cardio-types";
import { HOME_DATA_EVENT } from "@/lib/nutrition-sync";
import { nutritionDayKey } from "@/lib/nutrition-day";
import type { EnduranceActivityType } from "@prisma/client";
import { cn } from "@/lib/utils";

type CardioRow = {
  id: string;
  type: EnduranceActivityType;
  durationSec: number;
  distanceM: number | null;
  caloriesBurned: number | null;
  notes: string | null;
};

function formatKm(distanceM: number | null): string | null {
  if (distanceM == null || distanceM <= 0) return null;
  return `${(distanceM / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} km`;
}

function formatMin(durationSec: number): string {
  return `${Math.max(1, Math.round(durationSec / 60))} min`;
}

export function HomeTodayCardio() {
  const [rows, setRows] = useState<CardioRow[] | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      const day = nutritionDayKey();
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
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener(HOME_DATA_EVENT, load);
      window.removeEventListener("focus", load);
    };
  }, []);

  if (!rows || rows.length === 0) return null;

  const totalMin = Math.round(rows.reduce((s, r) => s + r.durationSec, 0) / 60);
  const kcalRows = rows.filter((r) => r.caloriesBurned != null && r.caloriesBurned > 0);
  const totalKcal = kcalRows.reduce((s, r) => s + (r.caloriesBurned ?? 0), 0);
  const visible = open || rows.length <= 2 ? rows : rows.slice(0, 2);

  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
        Heutiges Cardio
      </p>
      <ul className="mt-2 space-y-1.5">
        {visible.map((row) => {
          const km = formatKm(row.distanceM);
          return (
            <li key={row.id}>
              <Link
                href="/workouts/cardio"
                className="flex items-center justify-between gap-2 text-sm text-zinc-800 dark:text-zinc-100"
              >
                <span>
                  {cardioEmoji(row.type, row.notes)} {cardioDisplayLabel(row.type, row.notes)}
                </span>
                <span className="tabular-nums text-zinc-500">
                  {[km, formatMin(row.durationSec)].filter(Boolean).join(" · ")}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {rows.length > 2 ? (
        <button
          type="button"
          className="mt-2 flex items-center gap-1 text-[11px] text-accent"
          onClick={() => setOpen((v) => !v)}
        >
          <ChevronDown className={cn("h-3.5 w-3.5 transition", open && "rotate-180")} />
          {open ? "Weniger" : `${rows.length - 2} weitere`}
        </button>
      ) : null}
      <p className="mt-2 text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
        Gesamt {totalMin} min
        {kcalRows.length === rows.length && totalKcal > 0 ? ` · ${totalKcal} kcal` : ""}
      </p>
    </section>
  );
}
