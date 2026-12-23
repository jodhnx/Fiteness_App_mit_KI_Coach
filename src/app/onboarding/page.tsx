"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlaceholderNumberInput } from "@/components/ui/placeholder-number-input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { StepIndicator } from "@/components/onboarding/step-indicator";
import {
  ONBOARDING_GENDER_OPTIONS,
  ONBOARDING_ACTIVITY_SIMPLE,
  ONBOARDING_GOAL_SIMPLE,
  ONBOARDING_WELCOME_FEATURES,
  defaultNutritionGoalForMainGoal,
  type MainGoalKey,
} from "@/lib/onboarding-options";
import type { ActivityLevel, Gender } from "@prisma/client";
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  LineChart,
  Trophy,
  Utensils,
} from "lucide-react";
import { useOnboardingDarkTheme } from "@/hooks/use-onboarding-dark-theme";
import {
  PlanCalculationScreen,
  PLAN_CALC_STEPS,
} from "@/components/onboarding/plan-calculation-screen";
import { applyCalculatedTargetsToCaches } from "@/lib/target-cache-sync";
import { ACTIVITY_LABELS } from "@/lib/profile-calculations";
import { ONBOARDING_TRAINING_DAYS } from "@/lib/onboarding-options";

const TOTAL_STEPS = 6;

const FEATURE_ICONS = {
  brain: Brain,
  utensils: Utensils,
  dumbbell: Dumbbell,
  chart: LineChart,
  trophy: Trophy,
} as const;

function OptionButton({
  selected,
  onClick,
  label,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full min-h-12 rounded-2xl border px-4 py-3.5 text-left transition-all active:scale-[0.98]",
        selected
          ? "border-cyan-400/60 bg-cyan-500/20 text-white shadow-lg shadow-cyan-500/15"
          : "border-white/15 bg-zinc-900/80 text-zinc-100"
      )}
    >
      <span className="font-semibold block text-base">{label}</span>
      {hint && <span className="text-sm text-zinc-300 mt-1 block nexform-onboarding-muted">{hint}</span>}
    </button>
  );
}

export default function OnboardingPage() {
  useOnboardingDarkTheme(true);
  const router = useRouter();
  const { update } = useSession();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    calorieTarget: number;
    proteinTargetG: number;
    carbsTargetG: number;
    fatTargetG: number;
    estimatedGoalWeeks: number;
    recommendedTrainingDays: number;
  } | null>(null);

  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [age, setAge] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | null>(null);
  const [mainGoalKey, setMainGoalKey] = useState<MainGoalKey | null>(null);
  const [countryCode, setCountryCode] = useState<"AT" | "DE">("AT");
  const [workoutDaysPerWeek, setWorkoutDaysPerWeek] = useState(3);
  const [calcSteps, setCalcSteps] = useState(0);
  const [calcError, setCalcError] = useState<string | null>(null);
  const finishing = useRef(false);

  useEffect(() => {
    fetch("/api/onboarding")
      .then((r) => r.json())
      .then((d) => {
        if (d.completed) router.replace("/home");
      })
      .catch(() => {});
  }, [router]);

  function next() {
    if (step === 5) {
      void finish();
      return;
    }
    if (step < TOTAL_STEPS) setStep((s) => s + 1);
  }

  function back() {
    if (step > 1) setStep((s) => s - 1);
  }

  function canContinue(): boolean {
    switch (step) {
      case 1:
        return true;
      case 2:
        return (
          name.trim().length >= 2 &&
          gender != null &&
          !!age &&
          Number(age) >= 14 &&
          Number(age) <= 100 &&
          !!heightCm &&
          Number(heightCm) > 0 &&
          !!weightKg &&
          Number(weightKg) > 0
        );
      case 3:
        return mainGoalKey != null;
      case 4:
        return activityLevel != null;
      case 5:
        return activityLevel != null && mainGoalKey != null;
      default:
        return false;
    }
  }

  async function finish() {
    if (!canContinue() || !gender || !activityLevel || !mainGoalKey) {
      toast.error("Bitte alle Felder ausfüllen");
      return;
    }
    if (finishing.current) return;
    finishing.current = true;
    const nutritionGoal = defaultNutritionGoalForMainGoal(mainGoalKey);
    setLoading(true);
    setCalcError(null);
    setCalcSteps(0);
    setStep(6);
    try {
      setCalcSteps(1);
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          gender,
          age: Number(age),
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          activityLevel,
          mainGoalKey,
          experienceLevel: "BEGINNER",
          nutritionGoal,
          workoutDaysPerWeek,
          countryCode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.calculations?.calorieTarget) {
        setCalcError(data.error ?? "Speichern fehlgeschlagen");
        return;
      }
      setCalcSteps(5);
      setResult(data.calculations);
      await update({ onboardingComplete: true });
      const { getSession } = await import("next-auth/react");
      const sessionAfter = await getSession();
      const { warmPostLoginCachesAsync } = await import(
        "@/lib/post-login-cache"
      );
      const warmed = await warmPostLoginCachesAsync(sessionAfter?.user?.id ?? null);
      applyCalculatedTargetsToCaches(data.calculations);
      if (!warmed) {
        setCalcError("Dashboard konnte nicht vorbereitet werden");
        return;
      }
      setCalcSteps(PLAN_CALC_STEPS.length);
      window.setTimeout(() => {
        router.replace("/home");
      }, 700);
    } catch {
      setCalcError("Netzwerkfehler");
    } finally {
      finishing.current = false;
      setLoading(false);
    }
  }

  if (step === 6) {
    return (
      <PlanCalculationScreen
        completedSteps={calcSteps}
        result={result}
        error={calcError}
        onRetry={() => {
          setCalcError(null);
          void finish();
        }}
      />
    );
  }

  return (
    <div className="gradient-mesh fixed inset-0 flex flex-col overflow-hidden px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto overscroll-contain min-h-0">
        {step > 1 && step < 6 && (
          <StepIndicator step={step - 1} total={TOTAL_STEPS - 1} />
        )}

        <div className="flex-1 flex flex-col">
          {step === 1 && (
            <div className="flex-1 flex flex-col justify-center space-y-6">
              <div className="text-center">
                <p className="text-cyan-400 font-semibold tracking-widest text-xs uppercase mb-2">
                  Willkommen bei
                </p>
                <h1 className="text-4xl font-bold text-white">NEXFORM</h1>
                <p className="text-zinc-300 mt-3 text-sm leading-relaxed nexform-onboarding-muted">
                  Dein smarter Fitness-Begleiter — trainieren, essen, wachsen.
                </p>
              </div>

              <div className="space-y-3">
                {ONBOARDING_WELCOME_FEATURES.map((f) => {
                  const Icon = FEATURE_ICONS[f.icon];
                  return (
                    <div
                      key={f.title}
                      className="nexform-onboarding-card flex items-center gap-4 rounded-2xl p-4"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-semibold text-white">{f.title}</p>
                        <p className="text-sm text-zinc-300 nexform-onboarding-muted">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Erzähl uns etwas über dich</h2>
                <p className="text-zinc-300 text-sm mt-1 nexform-onboarding-muted">Für deinen personalisierten Plan</p>
              </div>

              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  className="mt-1.5 h-12 text-base"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dein Vorname"
                  autoComplete="name"
                />
              </div>

              <div>
                <Label>Geschlecht</Label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  {ONBOARDING_GENDER_OPTIONS.map((o) => (
                    <OptionButton
                      key={o.value}
                      selected={gender === o.value}
                      onClick={() => setGender(o.value)}
                      label={o.label}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="age">Alter</Label>
                  <PlaceholderNumberInput
                    id="age"
                    className="mt-1.5 h-12"
                    value={age ? Number(age) : null}
                    onChange={(v) => setAge(v != null ? String(v) : "")}
                    placeholder="18"
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <Label htmlFor="height">Größe</Label>
                  <PlaceholderNumberInput
                    id="height"
                    className="mt-1.5 h-12"
                    value={heightCm ? Number(heightCm) : null}
                    onChange={(v) => setHeightCm(v != null ? String(v) : "")}
                    placeholder="180 cm"
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <Label htmlFor="weight">Gewicht</Label>
                  <PlaceholderNumberInput
                    id="weight"
                    className="mt-1.5 h-12"
                    value={weightKg ? Number(weightKg) : null}
                    onChange={(v) => setWeightKg(v != null ? String(v) : "")}
                    placeholder="70 kg"
                    inputMode="decimal"
                  />
                </div>
              </div>
              <p className="text-[10px] text-zinc-300 nexform-onboarding-muted">Größe in cm · Gewicht in kg</p>

              <div>
                <Label>Wo wohnst du?</Label>
                <p className="text-[11px] text-zinc-300 mt-0.5 mb-1.5 nexform-onboarding-muted">
                  Für regionale Lebensmittel, Händler und Bezeichnungen
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <OptionButton
                    selected={countryCode === "AT"}
                    onClick={() => setCountryCode("AT")}
                    label="🇦🇹 Österreich"
                    hint="Topfen, Faschiertes, BILLA…"
                  />
                  <OptionButton
                    selected={countryCode === "DE"}
                    onClick={() => setCountryCode("DE")}
                    label="🇩🇪 Deutschland"
                    hint="Quark, Hackfleisch, REWE…"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Dein Ziel</h2>
                <p className="text-zinc-300 text-sm mt-1 nexform-onboarding-muted">Was möchtest du erreichen?</p>
              </div>
              <div className="space-y-2">
                {ONBOARDING_GOAL_SIMPLE.map((o) => (
                  <OptionButton
                    key={o.key}
                    selected={mainGoalKey === o.key}
                    onClick={() => setMainGoalKey(o.key)}
                    label={o.label}
                    hint={o.description}
                  />
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Bereit für deinen persönlichen Plan?</h2>
                <p className="text-zinc-300 text-sm mt-1 nexform-onboarding-muted">
                  Wir berechnen deine individuellen Kalorien- und Nährstoffziele basierend auf deinen Angaben.
                </p>
              </div>
              <div className="nexform-onboarding-card rounded-3xl p-4 space-y-2 text-sm text-zinc-200">
                <p>Körpergröße: {heightCm} cm</p>
                <p>Körpergewicht: {weightKg} kg</p>
                <p>Alter: {age}</p>
                <p>Aktivitätsniveau: {activityLevel ? ACTIVITY_LABELS[activityLevel] : "—"}</p>
                <p>Persönliches Ziel: {ONBOARDING_GOAL_SIMPLE.find((goal) => goal.key === mainGoalKey)?.label ?? "—"}</p>
                <p>Trainingshäufigkeit: {workoutDaysPerWeek}× pro Woche</p>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {ONBOARDING_TRAINING_DAYS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    className={cn(
                      "h-11 rounded-xl text-sm font-semibold",
                      workoutDaysPerWeek === days ? "bg-cyan-500 text-white" : "bg-white/10 text-zinc-200"
                    )}
                    onClick={() => setWorkoutDaysPerWeek(days)}
                  >
                    {days}×
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="text-sm text-zinc-300 underline"
                onClick={() => setStep(2)}
              >
                Angaben bearbeiten
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Deine Aktivität</h2>
                <p className="text-zinc-300 text-sm mt-1 nexform-onboarding-muted">Wie aktiv bist du im Alltag?</p>
              </div>
              <div className="space-y-2">
                {ONBOARDING_ACTIVITY_SIMPLE.map((o) => (
                  <OptionButton
                    key={o.value}
                    selected={activityLevel === o.value}
                    onClick={() => setActivityLevel(o.value)}
                    label={o.label}
                    hint={o.hint}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-6 mt-auto">
          {step > 1 && step < 6 && (
            <Button type="button" variant="outline" className="h-12 flex-1 rounded-2xl" onClick={back}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              Zurück
            </Button>
          )}
          <Button
            type="button"
            className={cn("h-12 rounded-2xl btn-accent font-semibold", step === 1 ? "w-full" : "flex-1")}
            disabled={step > 1 && step < 6 && (!canContinue() || loading)}
            onClick={next}
          >
            {loading ? "Berechne…" : step === 1 ? "Loslegen" : step === 5 ? "Mein Kalorienziel berechnen" : "Weiter"}
            {!loading && step !== 5 && step !== 1 && <ChevronRight className="h-4 w-4 ml-1" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
