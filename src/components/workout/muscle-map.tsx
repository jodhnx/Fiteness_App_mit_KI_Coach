"use client";

import { useMemo, useState } from "react";
import Model, { type IMuscleStats } from "react-body-highlighter";
import { cn } from "@/lib/utils";
import {
  BODY_MUSCLE_DE,
  mapMusclesToBody,
  recoveryColor,
  type BodyMuscle,
} from "@/lib/muscle-map";

type Mode = "exercise" | "recovery";

type Props = {
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  muscleGroup?: string;
  mode?: Mode;
  recoveryByGroup?: Record<string, number | null>;
  className?: string;
  onMuscleSelect?: (label: string, muscle: BodyMuscle) => void;
};

const GROUP_TO_BODY: Record<string, BodyMuscle[]> = {
  CHEST: ["chest"],
  BACK: ["upper-back", "lower-back"],
  SHOULDERS: ["front-deltoids", "back-deltoids"],
  NECK: ["neck", "trapezius"],
  BICEPS: ["biceps"],
  TRICEPS: ["triceps"],
  FOREARMS: ["forearm"],
  ABS: ["abs", "obliques"],
  LEGS: ["quadriceps", "hamstring", "gluteal"],
  CALVES: ["calves"],
  CARDIO: ["quadriceps", "calves"],
};

export function MuscleMap({
  primaryMuscles = [],
  secondaryMuscles = [],
  muscleGroup,
  mode = "exercise",
  recoveryByGroup,
  className,
  onMuscleSelect,
}: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const primary = useMemo(
    () => mapMusclesToBody([muscleGroup ?? "", ...primaryMuscles].filter(Boolean)),
    [muscleGroup, primaryMuscles]
  );
  const secondary = useMemo(
    () => mapMusclesToBody(secondaryMuscles).filter((m) => !primary.includes(m)),
    [primary, secondaryMuscles]
  );

  const data = useMemo(() => {
    if (mode === "recovery" && recoveryByGroup) {
      return Object.entries(recoveryByGroup).flatMap(([group, percent]) => {
        const muscles = GROUP_TO_BODY[group] ?? [];
        const frequency =
          percent == null ? 0 : percent >= 85 ? 1 : percent >= 65 ? 2 : percent >= 40 ? 3 : 4;
        return muscles.map((muscle) => ({
          name: group,
          muscles: [muscle],
          frequency,
        }));
      });
    }
    return [
      { name: "primary", muscles: primary, frequency: 2 },
      { name: "secondary", muscles: secondary, frequency: 1 },
    ];
  }, [mode, primary, recoveryByGroup, secondary]);

  const highlightedColors =
    mode === "recovery"
      ? ["#22C55E", "#EAB308", "#FB923C", "#EF4444"]
      : ["#FB923C", "#EF4444"];

  function handleClick(stats: IMuscleStats) {
    const muscle = stats.muscle as BodyMuscle;
    const label = BODY_MUSCLE_DE[muscle] ?? stats.muscle;
    setSelected(label);
    onMuscleSelect?.(label, muscle);
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="grid grid-cols-2 gap-3">
        {(["anterior", "posterior"] as const).map((view) => (
          <div
            key={view}
            className="rounded-2xl border border-zinc-200 bg-white p-2 dark:border-white/10 dark:bg-zinc-900/70"
          >
            <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
              {view === "anterior" ? "Vorne" : "Hinten"}
            </p>
            <Model
              type={view}
              data={data}
              bodyColor="var(--muscle-idle, #CBD5E1)"
              highlightedColors={highlightedColors}
              onClick={handleClick}
              style={{ width: "100%", padding: 0 }}
              svgStyle={{ width: "100%", height: "auto" }}
            />
          </div>
        ))}
      </div>
      {selected ? (
        <p className="text-center text-xs font-medium text-zinc-700 dark:text-zinc-200">{selected}</p>
      ) : (
        <p className="text-center text-[11px] text-zinc-500">Muskel antippen für den Namen</p>
      )}
      {mode === "exercise" ? (
        <div className="flex flex-wrap justify-center gap-3 text-[11px] text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" /> Primär
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FB923C]" /> Sekundär
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-2 text-[11px] text-zinc-500">
          <span>Grün gering</span>
          <span>Gelb mittel</span>
          <span>Orange erhöht</span>
          <span>Rot hoch</span>
          <span>Grau unzureichend</span>
        </div>
      )}
    </div>
  );
}

export function recoveryFill(percent: number | null) {
  return recoveryColor(percent);
}
