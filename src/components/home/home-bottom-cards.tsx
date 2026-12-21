"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { HomeDataPayload } from "@/lib/home-defaults";

type DeviceState = {
  status: "loading" | "ready" | "error";
  text: string;
};

function weekStartKey(now: Date): string {
  const day = new Date(now);
  const weekday = (day.getDay() + 6) % 7;
  day.setDate(day.getDate() - weekday);
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${month}-${date}`;
}

export function HomeBottomCards({ home }: { home: HomeDataPayload }) {
  const [documentedDays, setDocumentedDays] = useState<number | null>(null);
  const [device, setDevice] = useState<DeviceState>({ status: "loading", text: "Laden…" });
  const workouts = home.weeklyReport?.workouts ?? home.activityWeek?.count ?? 0;
  const recovery = home.healthToday?.recoveryScore ?? null;
  const achievement = home.recentAchievements?.[0] ?? home.gamification?.latestAchievement ?? null;

  useEffect(() => {
    const month = new Date().toISOString().slice(0, 7);
    const start = weekStartKey(new Date());
    let cancelled = false;
    void fetch(`/api/nutrition/calendar?month=${month}`, { credentials: "include" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data: { trackedDays?: string[] } | null) => {
        if (cancelled) return;
        const days = data?.trackedDays ?? [];
        setDocumentedDays(days.filter((day) => day >= start).length);
      })
      .catch(() => {
        if (!cancelled) setDocumentedDays(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const day = new Date().toLocaleDateString("sv-SE");
    let cancelled = false;
    void fetch(`/api/wearables/day?day=${day}&timeZone=${encodeURIComponent(timeZone)}`, {
      credentials: "include",
    })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data: { steps?: { value: number | null; hidden: string | null } } | null) => {
        if (cancelled) return;
        if (!data) {
          setDevice({ status: "error", text: "Gerätestatus nicht erreichbar." });
          return;
        }
        if (data.steps?.hidden) {
          setDevice({ status: "ready", text: data.steps.hidden });
          return;
        }
        if (data.steps?.value == null) {
          setDevice({ status: "ready", text: "Keine Uhr verbunden. Schritte bleiben leer." });
          return;
        }
        setDevice({
          status: "ready",
          text: `Importierte Schritte heute: ${data.steps.value.toLocaleString("de-DE")}`,
        });
      })
      .catch(() => {
        if (!cancelled) setDevice({ status: "error", text: "Gerätestatus nicht erreichbar." });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const context =
    device.status === "ready" && device.text.startsWith("Importierte")
      ? { href: "/geraete", title: "Gerät", text: device.text }
      : achievement
        ? { href: "/erfolge", title: "Letzter Erfolg", text: achievement.name }
        : recovery != null
          ? {
              href: "/progress",
              title: "Erholung",
              text: `Modellschätzung ${Math.round(recovery)} %`,
            }
          : { href: "/geraete", title: "Gerät", text: device.text };

  return (
    <section className="space-y-2" aria-label="Weitere Hinweise">
      <Link
        href="/workouts/journey"
        className="block rounded-2xl border border-zinc-200/90 bg-white px-4 py-3 dark:border-white/[0.08] dark:bg-zinc-900/55"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Diese Woche</p>
        <p className="mt-1 text-sm text-zinc-900 dark:text-white">
          {workouts} absolvierte Einheiten
          {documentedDays == null ? "" : ` · ${documentedDays} dokumentierte Ernährungstage`}
        </p>
      </Link>
      <Link
        href={context.href}
        className="block rounded-2xl border border-zinc-200/90 bg-white px-4 py-3 dark:border-white/[0.08] dark:bg-zinc-900/55"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{context.title}</p>
        <p className="mt-1 text-sm text-zinc-900 dark:text-white">{context.text}</p>
      </Link>
    </section>
  );
}
