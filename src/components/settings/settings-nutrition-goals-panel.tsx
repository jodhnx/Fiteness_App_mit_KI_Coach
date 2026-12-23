"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ACTIVITY_DESCRIPTIONS, ACTIVITY_LABELS } from "@/lib/profile-calculations";
import type { ActivityLevel, NutritionGoal } from "@prisma/client";
import { calculateNutritionTargets } from "@/lib/calorie-target";
import { NUTRITION_GOAL_LABELS } from "@/lib/nutrition";
import { applyCalculatedTargetsToCaches } from "@/lib/target-cache-sync";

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
    manualCalorieTarget?: boolean | null;
    weightKg?: number | null;
    heightCm?: number | null;
    age?: number | null;
    gender?: string | null;
    workoutDaysPerWeek?: number | null;
    trainingGoal?: string | null;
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
  error?: string;
};

type LoadState = "loading" | "ready" | "error";

export function SettingsNutritionGoalsPanel() {
  const [data, setData] = useState<ProfilePayload | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draftGoal, setDraftGoal] = useState<NutritionGoal | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);
  const [savedGoal, setSavedGoal] = useState(false);
  const [suggestion, setSuggestion] = useState<{
    ready?: boolean;
    reason?: string;
    currentTarget?: number;
    suggestedTarget?: number | null;
    deltaKcal?: number | null;
  } | null>(null);

  async function reload() {
    setLoadState((prev) => (prev === "ready" ? prev : "loading"));
    try {
      const profileRes = await fetch("/api/profile", { credentials: "include" });
      let body: ProfilePayload = {};
      try {
        body = (await profileRes.json()) as ProfilePayload;
      } catch {
        body = {};
      }
      if (!profileRes.ok) {
        setData(null);
        setLoadState("error");
        setLoadError(
          profileRes.status >= 500
            ? "Kalorienziel konnte nicht geladen werden. Bitte erneut versuchen."
            : body.error ?? "Kalorienziel konnte nicht geladen werden."
        );
        return;
      }
      setData(body);
      setLoadError(null);
      setLoadState("ready");
    } catch {
      setData(null);
      setLoadState("error");
      setLoadError("Netzwerkfehler. Kalorienziel konnte nicht geladen werden.");
      return;
    }

    try {
      const adaptiveRes = await fetch("/api/nutrition/adaptive", { credentials: "include" });
      if (adaptiveRes.ok) setSuggestion(await adaptiveRes.json());
      else setSuggestion(null);
    } catch {
      setSuggestion(null);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  const profile = data?.profile;
  const calc = data?.calculations;
  const storedTarget = profile?.calorieTarget ?? null;
  const target = storedTarget ?? calc?.calorieTarget ?? null;
  const tdee = calc?.tdee ?? null;
  const bmr = calc?.bmr ?? null;
  const adjustment = target != null && tdee != null ? target - tdee : null;
  const activity = profile?.activityLevel ?? null;
  const preview =
    draftGoal &&
    profile?.age &&
    profile.weightKg &&
    profile.heightCm &&
    profile.gender &&
    profile.activityLevel
      ? calculateNutritionTargets({
          age: profile.age,
          weightKg: profile.weightKg,
          heightCm: profile.heightCm,
          gender: profile.gender as "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY",
          activityLevel: profile.activityLevel,
          nutritionGoal: draftGoal,
          workoutDaysPerWeek: profile.workoutDaysPerWeek,
        })
      : null;

  async function patch(body: Record<string, unknown>) {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = (await res.json().catch(() => ({}))) as ProfilePayload & {
      error?: string;
    };
    if (!res.ok) {
      toast.error(payload.error ?? "Ziel konnte nicht gespeichert werden");
      return;
    }
    if (payload.calculations?.calorieTarget) {
      applyCalculatedTargetsToCaches(
        {
          calorieTarget: payload.calculations.calorieTarget,
          proteinTargetG: payload.calculations.proteinTargetG ?? 0,
          carbsTargetG: payload.calculations.carbsTargetG ?? 0,
          fatTargetG: payload.calculations.fatTargetG ?? 0,
          fiberTargetG: payload.calculations.fiberTargetG,
        },
        payload.profile ?? null
      );
    }
    toast.success("Ziele aktualisiert");
    await reload();
  }

  function confirmManualReplace(): boolean {
    if (!profile?.manualCalorieTarget) return true;
    return window.confirm(
      "Dein Kalorienziel wurde manuell festgelegt. Soll es durch die automatische Berechnung ersetzt werden?"
    );
  }

  if (loadState === "loading") {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Mein Kalorienziel</p>
          <p className="mt-1 text-sm text-zinc-500">Kalorienziel wird geladen …</p>
        </div>
      </section>
    );
  }

  if (loadState === "error") {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">Mein Kalorienziel</p>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-200">
            {loadError ?? "Kalorienziel konnte nicht geladen werden."}
          </p>
          <Button className="mt-4 h-11 rounded-xl" onClick={() => void reload()}>
            Erneut laden
          </Button>
        </div>
      </section>
    );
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
          <div className="flex justify-between"><dt>Ernährungsziel</dt><dd>{profile?.nutritionGoal ? NUTRITION_GOAL_LABELS[profile.nutritionGoal as NutritionGoal] ?? profile.nutritionGoal : "—"}</dd></div>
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
        <Button className="h-11 rounded-xl" onClick={() => setDraftGoal((profile?.nutritionGoal as NutritionGoal) ?? "MAINTENANCE")}>Ziel ändern</Button>
        <Link href="/settings?view=konto"><Button variant="secondary" className="h-11 w-full rounded-xl">Aktivität bearbeiten</Button></Link>
        <Link href="/settings?view=konto"><Button variant="secondary" className="h-11 w-full rounded-xl">Makronährstoffe anpassen</Button></Link>
        <Link href="/settings?view=konto"><Button variant="secondary" className="h-11 w-full rounded-xl">Kalorien manuell festlegen</Button></Link>
        <Button variant="secondary" className="h-11 rounded-xl" onClick={() => toast.message(`BMR ${bmr ?? "—"} · TDEE ${tdee ?? "—"} · Ziel ${target ?? "—"}`)}>Berechnung anzeigen</Button>
        <Button
          variant="secondary"
          className="h-11 rounded-xl"
          onClick={() => {
            if (!confirmManualReplace()) return;
            void patch({ manualCalorieTarget: false });
          }}
        >
          Neu berechnen
        </Button>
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

      {draftGoal && (
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <p className="text-sm font-semibold">Dein neues Kalorienziel</p>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(NUTRITION_GOAL_LABELS) as NutritionGoal[]).map((goal) => (
              <button
                key={goal}
                type="button"
                className={`h-11 rounded-xl text-xs font-semibold ${draftGoal === goal ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "bg-zinc-100 dark:bg-white/10"}`}
                onClick={() => setDraftGoal(goal)}
              >
                {NUTRITION_GOAL_LABELS[goal]}
              </button>
            ))}
          </div>
          {preview && (
            <div className="space-y-1 text-sm">
              <p>{(target ?? preview.calories).toLocaleString("de-DE")} kcal → {preview.calories.toLocaleString("de-DE")} kcal</p>
              <p>Protein {profile?.proteinTargetG ?? "—"} g → {preview.protein} g</p>
              <p>Kohlenhydrate {profile?.carbsTargetG ?? "—"} g → {preview.carbs} g</p>
              <p>Fett {profile?.fatTargetG ?? "—"} g → {preview.fat} g</p>
            </div>
          )}
          {!preview && (
            <p className="text-sm text-zinc-500">Für die Vorschau fehlen Profildaten wie Alter, Gewicht, Größe, Geschlecht oder Aktivität.</p>
          )}
          <Button
            className="h-11 w-full rounded-xl"
            disabled={savingGoal || !preview}
            onClick={() => {
              if (!draftGoal || savingGoal) return;
              if (!confirmManualReplace()) return;
              setSavingGoal(true);
              setSavedGoal(false);
              void fetch("/api/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nutritionGoal: draftGoal, manualCalorieTarget: false }),
              })
                .then(async (res) => {
                  const body = await res.json();
                  if (!res.ok || !body.calculations?.calorieTarget) {
                    toast.error(body.error ?? "Ziel konnte nicht gespeichert werden");
                    return;
                  }
                  applyCalculatedTargetsToCaches(body.calculations, body.profile ?? null);
                  setSavedGoal(true);
                  toast.success("Dein Kalorienziel wurde aktualisiert.");
                  await reload();
                })
                .catch(() => toast.error("Netzwerkfehler"))
                .finally(() => setSavingGoal(false));
            }}
          >
            {savingGoal ? "Dein Kalorienziel wird aktualisiert …" : savedGoal ? "Gespeichert" : "Neues Ziel übernehmen"}
          </Button>
          {savedGoal && preview && (
            <p className="text-sm text-emerald-600">Dein tägliches Kalorienziel: {preview.calories.toLocaleString("de-DE")} kcal</p>
          )}
        </div>
      )}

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
