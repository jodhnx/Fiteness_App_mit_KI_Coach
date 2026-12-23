"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ACTIVITY_DESCRIPTIONS, ACTIVITY_LABELS } from "@/lib/profile-calculations";
import type { ActivityLevel } from "@prisma/client";

type ProfilePayload = {
  profile?: {
    calorieTarget?: number | null;
    proteinTargetG?: number | null;
    carbsTargetG?: number | null;
    fatTargetG?: number | null;
    fiberTargetG?: number | null;
    nutritionGoal?: string | null;
    activityLevel?: ActivityLevel | null;
    calorieMode?: string | null;
    adaptiveCalories?: boolean | null;
    weightKg?: number | null;
    heightCm?: number | null;
    age?: number | null;
    gender?: string | null;
  };
  calculations?: {
    bmr?: number;
    tdee?: number;
    calorieTarget?: number;
    proteinTargetG?: number;
    carbsTargetG?: number;
    fatTargetG?: number;
    fiberTargetG?: number;
  } | null;
};

export function SettingsNutritionGoalsPanel() {
  const [data, setData] = useState<ProfilePayload | null>(null);
  const [suggestion, setSuggestion] = useState<{
    ready?: boolean;
    reason?: string;
    currentTarget?: number;
    suggestedTarget?: number | null;
    deltaKcal?: number | null;
  } | null>(null);

  async function reload() {
    const [profileRes, adaptiveRes] = await Promise.all([
      fetch("/api/profile", { credentials: "include" }),
      fetch("/api/nutrition/adaptive", { credentials: "include" }),
    ]);
    setData(await profileRes.json());
    if (adaptiveRes.ok) setSuggestion(await adaptiveRes.json());
  }

  useEffect(() => {
    void reload();
  }, []);

  const profile = data?.profile;
  const calc = data?.calculations;
  const target = profile?.calorieTarget ?? calc?.calorieTarget ?? null;
  const tdee = calc?.tdee ?? null;
  const bmr = calc?.bmr ?? null;
  const adjustment = target != null && tdee != null ? target - tdee : null;
  const activity = profile?.activityLevel ?? null;

  async function patch(body: Record<string, unknown>) {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      toast.error("Ziel konnte nicht gespeichert werden");
      return;
    }
    toast.success("Ziele aktualisiert");
    await reload();
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
        <p className="text-xs text-zinc-500">Mein Kalorienziel</p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-900 dark:text-white">
          {target != null ? `${target.toLocaleString("de-DE")} kcal` : "Noch nicht berechnet"}
        </p>
        <p className="mt-1 text-xs text-zinc-500">Schätzung, keine medizinische Vorgabe.</p>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Grundumsatz</dt><dd>{bmr != null ? `${bmr.toLocaleString("de-DE")} kcal` : "—"}</dd></div>
          <div className="flex justify-between"><dt>Erhaltungsbedarf</dt><dd>{tdee != null ? `${tdee.toLocaleString("de-DE")} kcal` : "—"}</dd></div>
          <div className="flex justify-between"><dt>Zielanpassung</dt><dd>{adjustment != null ? `${adjustment > 0 ? "+" : ""}${adjustment} kcal` : "—"}</dd></div>
          <div className="flex justify-between font-semibold"><dt>Tagesziel</dt><dd>{target != null ? `${target} kcal` : "—"}</dd></div>
          <div className="flex justify-between"><dt>Ernährungsziel</dt><dd>{profile?.nutritionGoal ?? "—"}</dd></div>
          <div className="flex justify-between"><dt>Aktivitätsniveau</dt><dd>{activity ? ACTIVITY_LABELS[activity] : "—"}</dd></div>
          <div className="flex justify-between"><dt>Berechnungsmodus</dt><dd>{profile?.calorieMode === "DYNAMIC" ? "Dynamisch" : "Fest"}</dd></div>
          <div className="flex justify-between"><dt>Automatische Analyse</dt><dd>{profile?.adaptiveCalories === false ? "Aus" : "Aktiviert"}</dd></div>
        </dl>
        {activity && (
          <p className="mt-3 text-xs text-zinc-500">{ACTIVITY_DESCRIPTIONS[activity]}</p>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
        <p className="text-sm font-semibold">Makronährstoffe</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Protein</dt><dd>{profile?.proteinTargetG ?? calc?.proteinTargetG ?? "—"} g</dd></div>
          <div className="flex justify-between"><dt>Kohlenhydrate</dt><dd>{profile?.carbsTargetG ?? calc?.carbsTargetG ?? "—"} g</dd></div>
          <div className="flex justify-between"><dt>Fett</dt><dd>{profile?.fatTargetG ?? calc?.fatTargetG ?? "—"} g</dd></div>
          <div className="flex justify-between"><dt>Ballaststoffe</dt><dd>{profile?.fiberTargetG ?? calc?.fiberTargetG ?? "—"} g</dd></div>
        </dl>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/settings?view=konto"><Button className="h-11 w-full rounded-xl">Ziel ändern</Button></Link>
        <Link href="/settings?view=konto"><Button variant="secondary" className="h-11 w-full rounded-xl">Aktivität bearbeiten</Button></Link>
        <Link href="/settings?view=konto"><Button variant="secondary" className="h-11 w-full rounded-xl">Makronährstoffe anpassen</Button></Link>
        <Link href="/settings?view=konto"><Button variant="secondary" className="h-11 w-full rounded-xl">Kalorien manuell festlegen</Button></Link>
        <Button variant="secondary" className="h-11 rounded-xl" onClick={() => toast.message(`BMR ${bmr ?? "—"} · TDEE ${tdee ?? "—"} · Ziel ${target ?? "—"}`)}>Berechnung anzeigen</Button>
        <Button variant="secondary" className="h-11 rounded-xl" onClick={() => void patch({ manualCalorieTarget: false })}>Neu berechnen</Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={profile?.calorieMode !== "DYNAMIC" ? "default" : "secondary"}
          className="h-11 rounded-xl"
          onClick={() => void patch({ calorieMode: "FIXED" })}
        >
          Festes Ziel
        </Button>
        <Button
          variant={profile?.calorieMode === "DYNAMIC" ? "default" : "secondary"}
          className="h-11 rounded-xl"
          onClick={() => void patch({ calorieMode: "DYNAMIC" })}
        >
          Dynamisches Ziel
        </Button>
      </div>

      {suggestion && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-zinc-900">
          <p>{suggestion.reason}</p>
          {suggestion.ready && suggestion.suggestedTarget != null && (
            <>
              <p className="mt-2">Bisheriges Ziel: {suggestion.currentTarget} kcal</p>
              <p>Neues Ziel: {suggestion.suggestedTarget} kcal</p>
              <p>Anpassung: {suggestion.deltaKcal} kcal</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  className="h-11 rounded-xl"
                  onClick={() =>
                    void fetch("/api/nutrition/adaptive", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ accept: true, suggestedTarget: suggestion.suggestedTarget }),
                    }).then(() => reload())
                  }
                >
                  Übernehmen
                </Button>
                <Button
                  variant="secondary"
                  className="h-11 rounded-xl"
                  onClick={() =>
                    void fetch("/api/nutrition/adaptive", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ accept: false }),
                    }).then(() => toast.success("Ziel beibehalten"))
                  }
                >
                  Ziel beibehalten
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
