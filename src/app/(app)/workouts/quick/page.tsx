"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { WorkoutBackLink } from "@/components/workout/workout-back-link";
import { Button } from "@/components/ui/button";
import { Play, Plus, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { startWorkoutAndNavigate } from "@/lib/workout-start";
import { ExercisePickerSheet } from "@/components/workout/exercise-picker-sheet";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import type { LibraryExercise } from "@/hooks/use-exercise-library-search";
import { cn } from "@/lib/utils";
import { wCard, wCardTight, wMuted, wTitle } from "@/lib/workout-ui";

/** Quick Workout — sofort starten, Übungen danach hinzufügen. */
export default function QuickWorkoutPage() {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [picked, setPicked] = useState<LibraryExercise[]>([]);
  const [starting, setStarting] = useState(false);

  const startWorkout = useCallback(async () => {
    setStarting(true);
    const result = await startWorkoutAndNavigate(router, {
      action: "start",
      name: "Quick Workout",
      exercises: picked.map((ex) => ({
        exerciseLibraryId: ex.id,
        exerciseName: ex.name,
      })),
    });
    setStarting(false);
    if (!result.ok) toast.error(result.error);
  }, [router, picked]);

  return (
    <div className="space-y-6 pb-28 max-w-lg mx-auto min-h-[70dvh] flex flex-col">
      <WorkoutBackLink />
      <div className="flex-1 flex flex-col">
        <div className={cn(wCard, "rounded-3xl p-6 text-center")}>
          <Zap className="h-12 w-12 text-zinc-500 dark:text-zinc-300 mx-auto mb-3" />
          <h1 className={cn("text-2xl font-bold", wTitle)}>Quick Workout</h1>
          <p className={cn("text-sm mt-2 leading-relaxed", wMuted)}>
            Sofort starten und Übungen während des Trainings hinzufügen.
          </p>
        </div>

        <ul className="mt-4 space-y-2">
          {picked.map((ex) => (
            <li
              key={ex.id}
              className={cn(wCardTight, "flex items-center justify-between")}
            >
              <ExerciseVisual
                name={ex.name}
                slug={ex.slug}
                muscleGroup={ex.muscleGroup}
                imageUrl={ex.imageUrl}
                equipment={ex.equipment}
                variant="thumb"
              />
              <div className="min-w-0 flex-1 px-3">
                <p className={cn("font-medium truncate", wTitle)}>{ex.name}</p>
                <p className="text-xs text-zinc-500 truncate">
                  {ex.muscleGroup}
                  {ex.equipment ? ` · ${ex.equipment}` : ""}
                </p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-11 w-11"
                onClick={() => setPicked((prev) => prev.filter((p) => p.id !== ex.id))}
                aria-label="Übung entfernen"
              >
                <X className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>

        <Button
          type="button"
          variant="outline"
          className="mt-3 h-12 rounded-2xl border-dashed"
          onClick={() => setPickerOpen(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Übung hinzufügen
        </Button>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full h-12 rounded-2xl"
        disabled={picked.length === 0}
        onClick={() => {
          void fetch("/api/workouts/templates", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: "Quick Workout",
              payload: {
                exercises: picked.map((ex) => ({ id: ex.id, name: ex.name })),
              },
            }),
          }).then(async (res) => {
            if (!res.ok) toast.error("Vorlage konnte nicht gespeichert werden");
            else toast.success("Als Vorlage gespeichert");
          });
        }}
      >
        Als Vorlage speichern
      </Button>
      <Button
        className="w-full h-16 text-lg rounded-2xl"
        disabled={starting}
        onClick={() => void startWorkout()}
      >
        <Play className="h-6 w-6 mr-2" />
        {starting ? "Startet…" : "Start"}
      </Button>

      <ExercisePickerSheet
        open={pickerOpen}
        multiple
        onClose={() => setPickerOpen(false)}
        onPick={(ex) => {
          setPicked((prev) => (prev.some((p) => p.id === ex.id) ? prev : [...prev, ex]));
        }}
        onPickBatch={(exercises) => {
          setPicked((prev) => {
            const next = [...prev];
            for (const exercise of exercises) {
              if (!next.some((item) => item.id === exercise.id)) next.push(exercise);
            }
            return next;
          });
        }}
        excludeIds={picked.map((p) => p.id)}
      />
    </div>
  );
}
