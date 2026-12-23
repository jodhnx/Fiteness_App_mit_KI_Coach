"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const PLAN_CALC_STEPS = [
  "Deine Angaben werden überprüft …",
  "Dein Grundumsatz wird berechnet …",
  "Dein Aktivitätsniveau wird berücksichtigt …",
  "Dein Kalorienziel wird erstellt …",
  "Deine Makronährstoffe werden berechnet …",
  "Dein Dashboard wird vorbereitet …",
] as const;

type Result = {
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
};

export function PlanCalculationScreen({
  completedSteps,
  result,
  error,
  onRetry,
}: {
  completedSteps: number;
  result: Result | null;
  error: string | null;
  onRetry: () => void;
}) {
  const done = result != null && completedSteps >= PLAN_CALC_STEPS.length;
  const progress = Math.round((Math.min(completedSteps, PLAN_CALC_STEPS.length) / PLAN_CALC_STEPS.length) * 100);

  return (
    <div className="gradient-mesh fixed inset-0 z-50 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <p className="text-3xl font-bold tracking-tight text-white">NEXFORM</p>
        <div className="mx-auto mt-4 h-2 w-16 rounded-full bg-cyan-400/80 animate-pulse" />

        {!done ? (
          <>
            <h1 className="mt-8 text-2xl font-bold text-white">Dein persönlicher Plan wird erstellt</h1>
            <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-cyan-400 transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <ul className="mt-6 space-y-2 text-left">
              {PLAN_CALC_STEPS.map((label, index) => {
                const complete = index < completedSteps;
                const active = index === completedSteps;
                return (
                  <li
                    key={label}
                    className={cn(
                      "flex items-center gap-2 text-sm",
                      complete ? "text-emerald-300" : active ? "text-white" : "text-zinc-500"
                    )}
                  >
                    {complete ? <Check className="h-4 w-4 shrink-0" /> : <span className="h-4 w-4 shrink-0" />}
                    {label}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            <div className="mx-auto mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <Check className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-white">Alles bereit!</h1>
            <p className="mt-4 text-sm text-zinc-300">Dein tägliches Kalorienziel</p>
            <p className="mt-1 text-4xl font-bold tabular-nums text-cyan-400">
              {result.calorieTarget.toLocaleString("de-DE")} kcal
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <p className="text-[10px] uppercase text-zinc-400">Protein</p>
                <p className="text-lg font-bold text-white">{result.proteinTargetG} g</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <p className="text-[10px] uppercase text-zinc-400">Kohlenhydrate</p>
                <p className="text-lg font-bold text-white">{result.carbsTargetG} g</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <p className="text-[10px] uppercase text-zinc-400">Fett</p>
                <p className="text-lg font-bold text-white">{result.fatTargetG} g</p>
              </div>
            </div>
          </>
        )}

        {error && (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-rose-300">{error}</p>
            <button
              type="button"
              className="h-12 w-full rounded-2xl bg-cyan-500 font-semibold text-white"
              onClick={onRetry}
            >
              Erneut versuchen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
