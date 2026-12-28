"use client";

import { useEffect, useMemo, useState } from "react";
import { LazyStatChart } from "@/components/charts/lazy-stat-chart";
import { cn } from "@/lib/utils";
import type { ChartRange } from "@/lib/progress-chart-utils";

type RecentExercise = { id: string; name: string };
type Point = { label: string; value: number };

const PERIODS: { id: ChartRange; label: string }[] = [
  { id: "day", label: "Tag" },
  { id: "week", label: "Woche" },
  { id: "month", label: "Monat" },
  { id: "year", label: "Jahr" },
  { id: "all", label: "Gesamt" },
];

export function ExerciseProgressChart() {
  const [period, setPeriod] = useState<ChartRange>("month");
  const [exercises, setExercises] = useState<RecentExercise[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [points, setPoints] = useState<Point[]>([]);

  useEffect(() => {
    void fetch("/api/exercises/recent", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = ((data?.exercises ?? []) as RecentExercise[]).slice(0, 12);
        setExercises(list);
        if (list[0]?.id) setSelectedId(list[0].id);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setPoints([]);
      return;
    }
    const range = period === "month" ? "month" : period;
    void fetch(`/api/exercises/${selectedId}/stats?range=${range}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const chart = (data?.progressChart ?? []) as { label: string; maxWeight: number }[];
        setPoints(chart.map((row) => ({ label: row.label, value: row.maxWeight })));
      })
      .catch(() => setPoints([]));
  }, [selectedId, period]);

  const selectedName = useMemo(
    () => exercises.find((item) => item.id === selectedId)?.name ?? "Übung",
    [exercises, selectedId]
  );

  return (
    <div className="card-premium space-y-3 p-4">
      <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Übungsfortschritt</h2>
      {exercises.length === 0 ? (
        <p className="py-4 text-center text-sm text-zinc-500">Noch keine Übungsdaten.</p>
      ) : (
        <>
          <select
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-zinc-900"
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            aria-label="Übung wählen"
          >
            {exercises.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <div className="grid w-full grid-cols-5 gap-0.5 rounded-lg bg-zinc-100/90 p-0.5 dark:bg-zinc-800/80">
            {PERIODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={cn(
                  "min-w-0 rounded-md px-0.5 py-1 text-center text-[10px] font-semibold",
                  period === item.id
                    ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                    : "text-zinc-500"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          {points.length > 0 ? (
            <LazyStatChart data={points} type="area" color="#818cf8" unit="kg" />
          ) : (
            <p className="py-4 text-center text-sm text-zinc-500">
              Für {selectedName} liegen in diesem Zeitraum keine Werte vor.
            </p>
          )}
        </>
      )}
    </div>
  );
}
