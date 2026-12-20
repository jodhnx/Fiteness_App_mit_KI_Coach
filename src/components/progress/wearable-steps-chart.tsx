"use client";

import { useEffect, useState } from "react";
import { Footprints } from "lucide-react";
import { cn } from "@/lib/utils";
import { LazyStatChart } from "@/components/charts/lazy-stat-chart";
import { groupSummableByLocalDay } from "@/lib/wearables/aggregation";
import type { AggregationType } from "@/lib/wearables/constants";
import type { ChartRange } from "@/lib/progress-chart-utils";

const PERIODS: { id: ChartRange; label: string }[] = [
  { id: "day", label: "Tag" },
  { id: "week", label: "Woche" },
  { id: "month", label: "Monat" },
  { id: "year", label: "Jahr" },
  { id: "all", label: "Gesamt" },
];

function rangeStart(range: ChartRange) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (range === "week") start.setDate(start.getDate() - 6);
  if (range === "month") start.setDate(start.getDate() - 29);
  if (range === "year") start.setDate(start.getDate() - 364);
  if (range === "all") start.setFullYear(start.getFullYear() - 5);
  return start;
}

/** Imported steps only. Empty periods stay empty instead of a zero line. */
export function WearableStepsChart() {
  const [period, setPeriod] = useState<ChartRange>("week");
  const [points, setPoints] = useState<{ label: string; value: number }[] | null>(null);

  useEffect(() => {
    const start = rangeStart(period);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const params = new URLSearchParams({
      from: start.toISOString(),
      to: end.toISOString(),
      metric: "STEPS",
      limit: "500",
    });
    let cancelled = false;
    setPoints(null);
    void fetch(`/api/wearables/metrics?${params}`, { credentials: "include" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const rows = (data?.rows ?? []) as {
          value: number;
          aggregationType: AggregationType;
          startAt: string;
        }[];
        setPoints(
          groupSummableByLocalDay(
            "STEPS",
            rows.map((row) => ({
              value: row.value,
              aggregationType: row.aggregationType,
              startAt: new Date(row.startAt),
            }))
          )
        );
      })
      .catch(() => {
        if (!cancelled) setPoints([]);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  return (
    <section className="card-premium space-y-3 p-4">
      <div className="flex items-center gap-2">
        <Footprints className="h-4 w-4 shrink-0 text-emerald-500" />
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
          Importierte Schritte
        </h2>
      </div>
      <div
        className="grid w-full grid-cols-5 gap-0.5 rounded-lg bg-zinc-100/90 p-0.5 dark:bg-zinc-800/80"
        role="group"
        aria-label="Zeitraum importierte Schritte"
      >
        {PERIODS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPeriod(item.id)}
            className={cn(
              "min-w-0 rounded-md px-0.5 py-1 text-center text-[10px] font-semibold leading-tight tracking-tight transition-colors sm:text-[11px]",
              period === item.id
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {points == null ? (
        <p className="text-xs text-zinc-500">Laden…</p>
      ) : points.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Keine importierten Schritte in diesem Zeitraum.
        </p>
      ) : (
        <LazyStatChart data={points} color="#10b981" type="bar" />
      )}
    </section>
  );
}
