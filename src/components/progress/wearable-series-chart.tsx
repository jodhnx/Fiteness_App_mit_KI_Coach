"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { LazyStatChart } from "@/components/charts/lazy-stat-chart";
import type { ChartRange } from "@/lib/progress-chart-utils";
import type { WearableMetric } from "@/lib/wearables/constants";

const PERIODS: { id: ChartRange; label: string }[] = [
  { id: "day", label: "Tag" },
  { id: "week", label: "Woche" },
  { id: "month", label: "Monat" },
  { id: "year", label: "Jahr" },
  { id: "all", label: "Gesamt" },
];

type Payload = {
  points: { label: string; value: number }[];
  limitation: string | null;
  hidden: string | null;
  unit: string;
  resolution: string;
  freshness?: "current" | "stale" | null;
  source?: string | null;
  measuredAt?: string | null;
};

const inflight = new Map<string, Promise<Payload | null>>();

function loadSeries(url: string): Promise<Payload | null> {
  const existing = inflight.get(url);
  if (existing) return existing;
  const pending = fetch(url, { credentials: "include" })
    .then(async (res) => (res.ok ? ((await res.json()) as Payload) : null))
    .finally(() => inflight.delete(url));
  inflight.set(url, pending);
  return pending;
}

export function WearableSeriesChart({
  metric,
  title,
  color,
  emptyLabel,
}: {
  metric: WearableMetric;
  title: string;
  color: string;
  emptyLabel: string;
}) {
  const [period, setPeriod] = useState<ChartRange>("week");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [payload, setPayload] = useState<Payload | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const params = new URLSearchParams({ metric, range: period, timeZone });
    let cancelled = false;
    setStatus((prev) => (prev === "ready" ? "ready" : "loading"));
    void loadSeries(`/api/wearables/series?${params}`)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setStatus("error");
          return;
        }
        setPayload(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [metric, period, attempt]);

  const points = payload?.points ?? [];
  const hasZero = points.some((point) => point.value === 0);
  const message =
    status === "loading"
      ? "Laden…"
      : status === "error"
        ? "Laden fehlgeschlagen."
        : payload?.hidden
          ? payload.hidden
          : points.length === 0
            ? emptyLabel
            : hasZero
              ? "Ein Wert 0 ist ein gemessener Nullwert, keine Lücke."
              : null;

  return (
    <section className="card-premium space-y-3 p-4">
      <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</h2>
      <div
        className="grid w-full grid-cols-5 gap-0.5 rounded-lg bg-zinc-100/90 p-0.5 dark:bg-zinc-800/80"
        role="group"
        aria-label={`Zeitraum ${title}`}
      >
        {PERIODS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPeriod(item.id)}
            className={cn(
              "min-w-0 rounded-md px-0.5 py-1 text-center text-[10px] font-semibold leading-tight sm:text-[11px]",
              period === item.id
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                : "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {message ? <p className="text-sm text-zinc-500">{message}</p> : null}
      {status === "error" ? (
        <button type="button" className="text-sm font-medium text-emerald-600" onClick={() => setAttempt((value) => value + 1)}>
          Erneut laden
        </button>
      ) : null}
      {status === "ready" && points.length > 0 ? (
        <LazyStatChart data={points} color={color} type="bar" />
      ) : null}
      {payload?.limitation ? <p className="text-xs text-zinc-500">{payload.limitation}</p> : null}
      {payload?.unit && points.length > 0 ? (
        <p className="text-xs text-zinc-500">Einheit: {payload.unit}. Lücken werden nicht verbunden.</p>
      ) : null}
      {payload?.freshness === "stale" ? (
        <p className="text-xs text-zinc-500">Letzte Messung ist älter als 36 Stunden.</p>
      ) : null}
      {metric === "VO2_MAX" && payload?.measuredAt ? (
        <p className="text-xs text-zinc-500">
          Messdatum: {new Date(payload.measuredAt).toLocaleString("de-DE")}
          {payload.source ? ` · Quelle: ${payload.source}` : " · Quelle nicht belegt"}
        </p>
      ) : null}
    </section>
  );
}

export function WearableSeriesBoard() {
  return (
    <div className="space-y-4">
      <WearableSeriesChart metric="STEPS" title="Importierte Schritte" color="#10b981" emptyLabel="Keine importierten Schritte in diesem Zeitraum." />
      <WearableSeriesChart metric="HEART_RATE" title="Herzfrequenz" color="#f43f5e" emptyLabel="Keine importierte Herzfrequenz in diesem Zeitraum." />
      <WearableSeriesChart metric="RESTING_HEART_RATE" title="Ruhepuls" color="#fb7185" emptyLabel="Kein importierter Ruhepuls. Es wird keiner geschätzt." />
      <WearableSeriesChart metric="HRV_SDNN" title="HRV SDNN" color="#a78bfa" emptyLabel="Keine SDNN-Werte. RMSSD wird hier nicht eingesetzt." />
      <WearableSeriesChart metric="HRV_RMSSD" title="HRV RMSSD" color="#8b5cf6" emptyLabel="Keine RMSSD-Werte. SDNN wird hier nicht eingesetzt." />
      <WearableSeriesChart metric="SLEEP_DURATION" title="Schlaf" color="#6366f1" emptyLabel="Kein importierter Schlaf in diesem Zeitraum." />
      <WearableSeriesChart metric="ACTIVE_ENERGY" title="Aktive Energie" color="#f97316" emptyLabel="Keine importierte aktive Energie in diesem Zeitraum." />
      <WearableSeriesChart metric="DISTANCE" title="Distanz" color="#0ea5e9" emptyLabel="Keine importierte Distanz in diesem Zeitraum." />
      <WearableSeriesChart metric="BLOOD_OXYGEN" title="Blutsauerstoff" color="#14b8a6" emptyLabel="Kein importierter Blutsauerstoff." />
      <WearableSeriesChart metric="RESPIRATORY_RATE" title="Atemfrequenz" color="#22d3ee" emptyLabel="Keine importierte Atemfrequenz." />
      <WearableSeriesChart metric="VO2_MAX" title="VO2max" color="#84cc16" emptyLabel="Kein importierter VO2max-Wert." />
    </div>
  );
}
