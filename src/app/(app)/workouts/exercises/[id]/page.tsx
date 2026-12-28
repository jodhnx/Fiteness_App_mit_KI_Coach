"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useCachedFetch } from "@/hooks/use-cached-fetch";
import { WorkoutNav } from "@/components/workout/workout-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LazyStatChart } from "@/components/charts/lazy-stat-chart";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import { ExerciseMuscleMap } from "@/components/workout/exercise-muscle-map";
import { wCard, wMuted, wTitle } from "@/lib/workout-ui";
import { cn } from "@/lib/utils";

export default function ExerciseStatsPage() {
  const params = useParams();
  const id = params.id as string;
  const [range, setRange] = useState<"day" | "week" | "month" | "year" | "all">("month");
  const { data } = useCachedFetch<{
    exercise: {
      slug: string;
      name: string;
      muscleGroup: string;
      equipment: string;
      difficulty: string;
      imageUrl: string | null;
      description: string;
      instructions: string;
      primaryMuscles: string[];
      secondaryMuscles: string[];
    };
    frequency: number;
    totalSets: number;
    bestWeight: number | null;
    bestVolume: number | null;
    estimated1RM: number | null;
    lastPerformance: {
      weightKg: number | null;
      reps: number | null;
      completedAt: string | null;
    } | null;
    progressChart: { label: string; volume: number; maxWeight: number }[];
    ratingAvg: number | null;
    ratingCount: number;
    popularity: number;
  }>(`exercise-stats-${id}-${range}`, `/api/exercises/${id}/stats?range=${range}`, 90_000, 8000, {
    revalidateOnMount: false,
    staleRatio: 0.9,
  });

  if (!data?.exercise) {
    return <p className="text-zinc-500 animate-pulse">Lädt...</p>;
  }

  const chartData = data.progressChart.map((p) => ({
    label: p.label,
    value: p.volume,
  }));
  const mistakes = data.exercise.description
    .split("Häufige Fehler:")[1]
    ?.split("Leichtere Alternative:")[0]
    ?.trim();

  return (
    <div className="space-y-6">
      <WorkoutNav />
      <ExerciseVisual
        name={data.exercise.name}
        slug={data.exercise.slug}
        muscleGroup={data.exercise.muscleGroup}
        imageUrl={data.exercise.imageUrl}
        equipment={data.exercise.equipment}
        variant="detail"
      />
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["day", "Tag"],
            ["week", "Woche"],
            ["month", "Monat"],
            ["year", "Jahr"],
            ["all", "Gesamt"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={cn(
              "h-11 rounded-xl px-3 text-xs font-semibold",
              range === id ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-700"
            )}
            onClick={() => setRange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <h1 className={cn("text-2xl font-bold", wTitle)}>{data.exercise.name}</h1>
      <p className={cn("text-sm", wMuted)}>
        {data.exercise.muscleGroup} · {data.exercise.equipment}
      </p>

      <ExerciseMuscleMap
        muscleGroup={data.exercise.muscleGroup}
        primaryMuscles={data.exercise.primaryMuscles}
        secondaryMuscles={data.exercise.secondaryMuscles}
      />

      <div className={cn(wCard, "space-y-2 p-4")}>
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Primär</p>
        <p className="text-sm">{data.exercise.primaryMuscles.join(", ") || data.exercise.muscleGroup}</p>
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Sekundär</p>
        <p className="text-sm">{data.exercise.secondaryMuscles.join(", ") || "—"}</p>
      </div>

      {data.exercise.instructions ? (
        <div className={cn(wCard, "space-y-2 p-4")}>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Ausführung</p>
          <p className="whitespace-pre-line text-sm text-zinc-700 dark:text-zinc-300">{data.exercise.instructions}</p>
        </div>
      ) : null}

      {mistakes ? (
        <div className={cn(wCard, "space-y-2 p-4")}>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Typische Fehler</p>
          <p className="text-sm text-zinc-700 dark:text-zinc-300">{mistakes}</p>
        </div>
      ) : null}

      {(data.lastPerformance || data.estimated1RM != null) && (
        <div className={cn(wCard, "px-4 py-3 space-y-1")}>
          {data.lastPerformance && (
            <p className="text-sm text-zinc-800 dark:text-zinc-200 tabular-nums">
              Letztes Mal: {data.lastPerformance.weightKg ?? "—"} kg ×{" "}
              {data.lastPerformance.reps ?? "—"}
            </p>
          )}
          {data.estimated1RM != null && (
            <p className={cn("text-sm tabular-nums", wMuted)}>
              Geschätztes 1RM: {Math.round(data.estimated1RM)} kg (Schätzung)
            </p>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-zinc-500">Bestes Gewicht</p>
            <p className="text-xl font-bold">{data.bestWeight ?? "—"} kg</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-zinc-500">Bestes Volumen</p>
            <p className="text-xl font-bold">{data.bestVolume ?? "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-zinc-500">Häufigkeit</p>
            <p className="text-xl font-bold">{data.frequency}×</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-zinc-500">Bewertung · Beliebtheit</p>
            <p className="text-xl font-bold">
              {data.ratingAvg?.toFixed(1) ?? "—"} · {data.popularity}
            </p>
          </CardContent>
        </Card>
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Fortschritt (Volumen/Woche)</CardTitle>
          </CardHeader>
          <CardContent>
            <LazyStatChart data={chartData} />
          </CardContent>
        </Card>
      )}

      <p className="text-sm text-zinc-500">{data.totalSets} abgeschlossene Sätze im gewählten Zeitraum</p>
    </div>
  );
}
