"use client";

import { cn } from "@/lib/utils";

const FRONT: Record<string, string> = {
  CHEST: "Brust",
  SHOULDERS: "Schultern",
  BICEPS: "Bizeps",
  ABS: "Bauch",
  LEGS: "Beine",
  CALVES: "Waden",
};

const BACK: Record<string, string> = {
  BACK: "Rücken",
  TRICEPS: "Trizeps",
  FOREARMS: "Unterarme",
};

type Props = {
  muscleGroup: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
};

export function ExerciseMuscleMap({ muscleGroup, primaryMuscles = [], secondaryMuscles = [] }: Props) {
  const primary = new Set([muscleGroup, ...primaryMuscles.map(normalizeMuscle)]);
  const secondary = new Set(secondaryMuscles.map(normalizeMuscle));

  return (
    <div className="grid grid-cols-2 gap-3">
      <MuscleSide title="Vorne" regions={FRONT} primary={primary} secondary={secondary} />
      <MuscleSide title="Hinten" regions={BACK} primary={primary} secondary={secondary} />
    </div>
  );
}

function MuscleSide({
  title,
  regions,
  primary,
  secondary,
}: {
  title: string;
  regions: Record<string, string>;
  primary: Set<string>;
  secondary: Set<string>;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-white/10 dark:bg-zinc-900/60">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{title}</p>
      <div className="space-y-1.5">
        {Object.entries(regions).map(([key, label]) => {
          const isPrimary = primary.has(key) || primary.has(label);
          const isSecondary = !isPrimary && (secondary.has(key) || secondary.has(label));
          return (
            <div
              key={key}
              className={cn(
                "rounded-lg px-2 py-1.5 text-xs font-medium",
                isPrimary && "bg-rose-500/15 text-rose-700 dark:text-rose-300",
                isSecondary && "bg-amber-500/15 text-amber-800 dark:text-amber-200",
                !isPrimary && !isSecondary && "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
              )}
            >
              {label}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function normalizeMuscle(value: string): string {
  const text = value.toLowerCase();
  if (text.includes("brust") || text.includes("chest") || text.includes("pectoral")) return "CHEST";
  if (text.includes("rücken") || text.includes("lat") || text.includes("trap")) return "BACK";
  if (text.includes("schulter") || text.includes("delt")) return "SHOULDERS";
  if (text.includes("bizeps") || text.includes("biceps")) return "BICEPS";
  if (text.includes("trizeps") || text.includes("triceps")) return "TRICEPS";
  if (text.includes("bauch") || text.includes("abdominal")) return "ABS";
  if (text.includes("wade") || text.includes("calf")) return "CALVES";
  if (text.includes("unterarm") || text.includes("forearm")) return "FOREARMS";
  if (text.includes("bein") || text.includes("quad") || text.includes("glute") || text.includes("hamstring")) return "LEGS";
  return value;
}
