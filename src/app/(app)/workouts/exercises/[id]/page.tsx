"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, Star } from "lucide-react";
import { useCachedFetch } from "@/hooks/use-cached-fetch";
import { LazyStatChart } from "@/components/charts/lazy-stat-chart";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import { ExerciseMuscleMap } from "@/components/workout/exercise-muscle-map";
import { wCard, wMuted, wTitle } from "@/lib/workout-ui";
import { cn } from "@/lib/utils";

const EQUIPMENT_DE: Record<string, string> = {
  BARBELL: "Langhantel",
  DUMBBELL: "Kurzhantel",
  MACHINE: "Maschine",
  CABLE: "Kabelzug",
  BODYWEIGHT: "Körpergewicht",
  KETTLEBELL: "Kettlebell",
  BAND: "Widerstandsband",
  OTHER: "Sonstiges",
};

const DIFFICULTY_DE: Record<string, string> = {
  BEGINNER: "Anfänger",
  INTERMEDIATE: "Fortgeschritten",
  ADVANCED: "Erfahren",
};

export default function ExerciseStatsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [range, setRange] = useState<"day" | "week" | "month" | "year" | "all">("month");
  const [favorite, setFavorite] = useState(false);
  const { data, loading, error } = useCachedFetch<{
    exercise: {
      id?: string;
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
    revalidateOnMount: true,
    staleRatio: 0.9,
  });

  if (!data?.exercise) {
    if (error) {
      return <p className="text-zinc-500">{error}</p>;
    }
    return <p className="text-zinc-500 animate-pulse">{loading ? "Lädt..." : "Übung wird geladen…"}</p>;
  }

  const chartData = data.progressChart.map((p) => ({
    label: p.label,
    value: p.maxWeight || p.volume,
  }));
  const instructionLines = data.exercise.instructions.split("\n").filter(Boolean);
  const mistakeStart = instructionLines.findIndex((line) => line.startsWith("Typische Fehler"));
  const safetyStart = instructionLines.findIndex((line) => line.startsWith("Sicherheit"));
  const steps = instructionLines.slice(0, mistakeStart === -1 ? undefined : mistakeStart);
  const mistakes =
    mistakeStart >= 0
      ? instructionLines.slice(mistakeStart + 1, safetyStart === -1 ? undefined : safetyStart)
      : [];
  const safety = safetyStart >= 0 ? instructionLines.slice(safetyStart + 1) : [];

  async function toggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    await fetch(
      next
        ? "/api/exercises/favorites"
        : `/api/exercises/favorites?exerciseLibraryId=${encodeURIComponent(id)}`,
      next
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ exerciseLibraryId: id }),
          }
        : { method: "DELETE", credentials: "include" }
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-5 pb-28">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800"
          aria-label="Zurück"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => void toggleFavorite()}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800"
          aria-label="Favorit"
        >
          <Star className={cn("h-5 w-5", favorite ? "fill-amber-400 text-amber-400" : "text-zinc-500")} />
        </button>
      </div>

      <h1 className={cn("text-2xl font-bold", wTitle)}>{data.exercise.name}</h1>

      <ExerciseVisual
        name={data.exercise.name}
        slug={data.exercise.slug}
        muscleGroup={data.exercise.muscleGroup}
        imageUrl={data.exercise.imageUrl}
        equipment={data.exercise.equipment}
        variant="detail"
      />

      <p className={cn("text-sm", wMuted)}>
        {EQUIPMENT_DE[data.exercise.equipment] ?? data.exercise.equipment}
        {" · "}
        {DIFFICULTY_DE[data.exercise.difficulty] ?? data.exercise.difficulty}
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

      {steps.length > 0 ? (
        <div className={cn(wCard, "space-y-2 p-4")}>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Ausführung</p>
          <ol className="list-decimal space-y-1 pl-4 text-sm text-zinc-700 dark:text-zinc-300">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      ) : null}

      {mistakes.length > 0 ? (
        <div className={cn(wCard, "space-y-2 p-4")}>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Typische Fehler</p>
          <ul className="list-disc space-y-1 pl-4 text-sm text-zinc-700 dark:text-zinc-300">
            {mistakes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {safety.length > 0 ? (
        <div className={cn(wCard, "space-y-2 p-4")}>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Sicherheit</p>
          <ul className="list-disc space-y-1 pl-4 text-sm text-zinc-700 dark:text-zinc-300">
            {safety.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["day", "Tag"],
            ["week", "Woche"],
            ["month", "Monat"],
            ["year", "Jahr"],
            ["all", "Gesamt"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={cn(
              "h-11 rounded-xl px-3 text-xs font-semibold",
              range === key ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-700"
            )}
            onClick={() => setRange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className={cn(wCard, "p-4")}>
          <p className="text-xs text-zinc-500">Letztes Gewicht</p>
          <p className="text-xl font-bold">{data.lastPerformance?.weightKg ?? "—"} kg</p>
        </div>
        <div className={cn(wCard, "p-4")}>
          <p className="text-xs text-zinc-500">Letzte Wiederholungen</p>
          <p className="text-xl font-bold">{data.lastPerformance?.reps ?? "—"}</p>
        </div>
        <div className={cn(wCard, "p-4")}>
          <p className="text-xs text-zinc-500">Persönlicher Rekord</p>
          <p className="text-xl font-bold">{data.bestWeight ?? "—"} kg</p>
        </div>
        <div className={cn(wCard, "p-4")}>
          <p className="text-xs text-zinc-500">Volumen</p>
          <p className="text-xl font-bold">{data.bestVolume ?? "—"}</p>
        </div>
        <div className={cn(wCard, "col-span-2 p-4")}>
          <p className="text-xs text-zinc-500">Trainingseinheiten</p>
          <p className="text-xl font-bold">{data.frequency}</p>
        </div>
      </div>

      {chartData.length > 0 ? (
        <div className={cn(wCard, "p-4")}>
          <p className="mb-2 text-sm font-semibold">Gewichtsentwicklung</p>
          <LazyStatChart data={chartData} />
        </div>
      ) : (
        <p className="text-sm text-zinc-500">Noch keine gespeicherten Sätze für diese Übung.</p>
      )}

      <Link
        href="/workouts/quick"
        className="flex h-12 items-center justify-center rounded-2xl bg-accent text-sm font-semibold text-white"
      >
        Übung hinzufügen
      </Link>
    </div>
  );
}
