"use client";

import { useEffect, useState } from "react";
import { getCacheOwner } from "@/lib/client-cache";
import { nutritionDayKey } from "@/lib/nutrition-day";
import { acceptWearableResponse, WEARABLE_REFRESH_EVENT } from "@/lib/wearables/day-client";

type MetricState = {
  value: number | null;
  limitation: string | null;
  hidden: string | null;
  source: string | null;
};

type SleepState = {
  durationSec: number | null;
  wakeDay: string | null;
  limitation: string | null;
  stale: boolean;
};

type Status = "loading" | "ready" | "error";

function metricLabel(metric: MetricState, unit: string, loading: boolean, failed: boolean) {
  if (loading) return "Laden…";
  if (failed) return "Nicht erreichbar";
  if (metric.hidden) return metric.hidden;
  if (metric.limitation) return metric.limitation;
  if (metric.value == null) return "Kein Import";
  return `${metric.value.toLocaleString("de-DE")} ${unit}`;
}

/** Imported day values stay in memory for this view. They are not written to browser storage. */
export function WearableTodayCard() {
  const [status, setStatus] = useState<Status>("loading");
  const [steps, setSteps] = useState<MetricState>({
    value: null,
    limitation: null,
    hidden: null,
    source: null,
  });
  const [energy, setEnergy] = useState<MetricState>({
    value: null,
    limitation: null,
    hidden: null,
    source: null,
  });
  const [sleep, setSleep] = useState<SleepState>({
    durationSec: null,
    wakeDay: null,
    limitation: null,
    stale: false,
  });
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    const refresh = () => setGeneration((current) => current + 1);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener(WEARABLE_REFRESH_EVENT, refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(WEARABLE_REFRESH_EVENT, refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    const ownerAtStart = getCacheOwner();
    const generationAtStart = generation;
    const day = nutritionDayKey();
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const params = new URLSearchParams({ day, timeZone });
    let cancelled = false;
    void fetch(`/api/wearables/day?${params}`, { credentials: "include" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) {
          if (!cancelled && !data) setStatus("error");
          return;
        }
        if (
          !acceptWearableResponse({
            ownerAtStart,
            ownerNow: getCacheOwner(),
            generationAtStart,
            generationNow: generation,
          })
        ) {
          return;
        }
        setSteps(data.steps);
        setEnergy(data.activeEnergy);
        setSleep(data.sleep);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [generation]);

  const failed = status === "error";
  const loading = status === "loading";
  const sleepText = loading
    ? "Laden…"
    : failed
      ? "Nicht erreichbar"
      : sleep.limitation
        ? sleep.limitation
        : sleep.durationSec == null
          ? "Kein Import"
          : `${Math.round(sleep.durationSec / 60)} min${sleep.stale ? " · veraltet" : ""}`;

  return (
    <section className="card-premium space-y-2 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        Importierte Tagesdaten
      </p>
      <p className="text-sm text-zinc-900 dark:text-white">
        Schritte: {metricLabel(steps, "Schritte", loading, failed)}
      </p>
      <p className="text-sm text-zinc-900 dark:text-white">
        Aktive Energie: {metricLabel(energy, "kcal", loading, failed)}
      </p>
      <p className="text-xs text-zinc-500">Aktive Energie zählt nicht auf das Kalorienziel.</p>
      <p className="text-sm text-zinc-900 dark:text-white">
        Schlaf: {sleepText}
        {sleep.wakeDay ? ` · Aufwachtag ${sleep.wakeDay}` : ""}
      </p>
      {steps.source ? <p className="text-xs text-zinc-500">Quelle Schritte: {steps.source}</p> : null}
    </section>
  );
}
