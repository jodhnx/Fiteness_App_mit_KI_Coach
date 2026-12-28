"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Copy, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { invalidateCache } from "@/lib/client-cache";
import { CACHE_KEYS } from "@/lib/cache-manager";
import { TRAINING_WEEKDAYS } from "@/lib/workout-categories";
import { ExercisePickerSheet } from "@/components/workout/exercise-picker-sheet";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import type { LibraryExercise } from "@/hooks/use-exercise-library-search";
import { startWorkoutAndNavigate } from "@/lib/workout-start";
import {
  addExercisesToDay,
  clearCustomPlanDraft,
  createEmptyDay,
  createEmptyDraft,
  duplicateDraftDay,
  MAX_CUSTOM_PLAN_DAYS,
  moveDraftExercise,
  readCustomPlanDraft,
  serializeDraftForCreate,
  writeCustomPlanDraft,
  type CustomPlanDraft,
  type CustomPlanDraftDay,
  type CustomPlanDraftExercise,
} from "@/lib/custom-plan-draft";
import { wCard, wChipOff, wChipOn, wMuted, wTitle } from "@/lib/workout-ui";

function weekdayName(weekday: number | null, fallback: string): string {
  if (weekday == null) return fallback;
  return TRAINING_WEEKDAYS.find((day) => day.id === weekday)?.label ?? fallback;
}

export default function CreatePlanPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<CustomPlanDraft>(createEmptyDraft);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickerDayId, setPickerDayId] = useState<string | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<{ dayId: string; tempId: string } | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    const stored = readCustomPlanDraft();
    if (stored) setDraft(stored);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    writeCustomPlanDraft(draft);
  }, [draft, ready]);

  const pickerDay = useMemo(
    () => draft.days.find((day) => day.tempId === pickerDayId) ?? null,
    [draft.days, pickerDayId]
  );

  function updateDay(dayId: string, patch: Partial<CustomPlanDraftDay>) {
    setDraft((prev) => ({
      ...prev,
      days: prev.days.map((day) => (day.tempId === dayId ? { ...day, ...patch } : day)),
    }));
  }

  function updateExercise(dayId: string, tempId: string, patch: Partial<CustomPlanDraftExercise>) {
    setDraft((prev) => ({
      ...prev,
      days: prev.days.map((day) =>
        day.tempId === dayId
          ? {
              ...day,
              exercises: day.exercises.map((exercise) =>
                exercise.tempId === tempId ? { ...exercise, ...patch } : exercise
              ),
            }
          : day
      ),
    }));
  }

  function addDaysExercises(dayId: string, exercises: LibraryExercise[]) {
    setDraft((prev) => ({
      ...prev,
      days: prev.days.map((day) =>
        day.tempId === dayId ? addExercisesToDay(day, exercises) : day
      ),
    }));
  }

  async function persist(startAfter: boolean) {
    if (!draft.name.trim()) {
      toast.error("Bitte einen Plannamen eingeben");
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const payload = serializeDraftForCreate(draft);
      const res = await fetch("/api/workouts/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          template: "CUSTOM",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Plan konnte nicht erstellt werden");
        return;
      }

      clearCustomPlanDraft();
      invalidateCache(CACHE_KEYS.PLANS_LIST);
      invalidateCache("workouts-my-plans-hub");

      const planId = data.plan?.id as string | undefined;
      const firstDay = (data.plan?.days as { id: string; name: string }[] | undefined)?.find(
        (_, index) => (draft.days[index]?.exercises.length ?? 0) > 0
      );
      if (startAfter && planId && firstDay) {
        const result = await startWorkoutAndNavigate(router, {
          action: "start",
          workoutPlanId: planId,
          workoutDayId: firstDay.id,
          name: `${draft.name.trim()} – ${firstDay.name}`,
        });
        if (!result.ok) {
          toast.error(result.error);
          router.push(`/workouts/plans/${planId}`);
        }
        return;
      }
      if (planId) router.push(`/workouts/plans/${planId}`);
    } catch {
      toast.error("Plan konnte nicht erstellt werden");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 pb-28">
      <div>
        <h1 className={cn("text-2xl font-bold", wTitle)}>Eigener Plan</h1>
        <p className={cn("mt-1 text-sm", wMuted)}>Name, Tage und Übungen auf einer Seite.</p>
      </div>

      <div>
        <Label htmlFor="planName">Planname</Label>
        <Input
          id="planName"
          className="mt-2 h-12 rounded-2xl"
          placeholder="Oberkörper / Unterkörper"
          value={draft.name}
          onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
        />
      </div>

      {draft.days.map((day, dayIndex) => (
        <section key={day.tempId} className={cn(wCard, "space-y-3 p-4")}>
          <div className="flex items-center gap-2">
            <Input
              value={day.name}
              onChange={(e) => updateDay(day.tempId, { name: e.target.value })}
              className="h-11 rounded-xl font-semibold"
              aria-label="Trainingstag"
            />
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 dark:border-white/10"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  days:
                    prev.days.length >= MAX_CUSTOM_PLAN_DAYS
                      ? prev.days
                      : [
                          ...prev.days.slice(0, dayIndex + 1),
                          duplicateDraftDay(day),
                          ...prev.days.slice(dayIndex + 1),
                        ],
                }))
              }
              aria-label="Tag duplizieren"
            >
              <Copy className="h-4 w-4" />
            </button>
            {draft.days.length > 1 && (
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 text-rose-600 dark:border-white/10"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    days: prev.days.filter((item) => item.tempId !== day.tempId),
                  }))
                }
                aria-label="Tag entfernen"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              className={cn(
                "h-9 shrink-0 rounded-full px-3 text-xs font-medium",
                day.weekday == null ? wChipOn : wChipOff
              )}
              onClick={() => updateDay(day.tempId, { weekday: null })}
            >
              Ohne Tag
            </button>
            {TRAINING_WEEKDAYS.map((weekday) => (
              <button
                key={weekday.id}
                type="button"
                className={cn(
                  "h-9 shrink-0 rounded-full px-3 text-xs font-medium",
                  day.weekday === weekday.id ? wChipOn : wChipOff
                )}
                onClick={() =>
                  updateDay(day.tempId, {
                    weekday: weekday.id,
                    name:
                      day.name.startsWith("Tag ") || TRAINING_WEEKDAYS.some((item) => item.label === day.name)
                        ? weekdayName(weekday.id, day.name)
                        : day.name,
                  })
                }
              >
                {weekday.short}
              </button>
            ))}
          </div>

          <ul className="space-y-2">
            {day.exercises.map((exercise, exerciseIndex) => (
              <li key={exercise.tempId} className="rounded-2xl border border-zinc-200 p-3 dark:border-white/10">
                <div className="flex items-start justify-between gap-2">
                  <ExerciseVisual
                    name={exercise.name}
                    muscleGroup={exercise.muscleGroup ?? "CHEST"}
                    variant="thumb"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate font-semibold", wTitle)}>{exercise.name}</p>
                    <p className="text-xs text-zinc-500">
                      {exercise.setTargets.length} × {exercise.targetReps}
                      {exercise.muscleGroup ? ` · ${exercise.muscleGroup}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      className="h-11 w-11 rounded-xl border border-zinc-200 dark:border-white/10"
                      disabled={exerciseIndex === 0}
                      onClick={() =>
                        updateDay(day.tempId, {
                          exercises: moveDraftExercise(day.exercises, exerciseIndex, exerciseIndex - 1),
                        })
                      }
                      aria-label="Nach oben"
                    >
                      <ChevronUp className="mx-auto h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="h-11 w-11 rounded-xl border border-zinc-200 dark:border-white/10"
                      disabled={exerciseIndex === day.exercises.length - 1}
                      onClick={() =>
                        updateDay(day.tempId, {
                          exercises: moveDraftExercise(day.exercises, exerciseIndex, exerciseIndex + 1),
                        })
                      }
                      aria-label="Nach unten"
                    >
                      <ChevronDown className="mx-auto h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="h-11 rounded-xl border border-zinc-200 px-3 text-xs dark:border-white/10"
                      onClick={() => {
                        setReplaceTarget({ dayId: day.tempId, tempId: exercise.tempId });
                        setPickerDayId(day.tempId);
                      }}
                    >
                      Tausch
                    </button>
                    <button
                      type="button"
                      className="h-11 w-11 rounded-xl border border-zinc-200 text-rose-600 dark:border-white/10"
                      onClick={() =>
                        updateDay(day.tempId, {
                          exercises: day.exercises.filter((item) => item.tempId !== exercise.tempId),
                        })
                      }
                      aria-label="Übung entfernen"
                    >
                      <Trash2 className="mx-auto h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <label className="text-xs text-zinc-500">
                    Sätze
                    <Input
                      type="number"
                      min={1}
                      max={12}
                      className="mt-1 h-11 rounded-xl"
                      value={exercise.setTargets.length}
                      onChange={(e) => {
                        const count = Math.max(1, Math.min(12, Number(e.target.value) || 1));
                        const next = Array.from({ length: count }, (_, index) =>
                          exercise.setTargets[index] ?? { weightKg: null, reps: null }
                        );
                        updateExercise(day.tempId, exercise.tempId, { setTargets: next });
                      }}
                    />
                  </label>
                  <label className="text-xs text-zinc-500">
                    Wdh.
                    <Input
                      className="mt-1 h-11 rounded-xl"
                      value={exercise.targetReps}
                      onChange={(e) =>
                        updateExercise(day.tempId, exercise.tempId, { targetReps: e.target.value })
                      }
                    />
                  </label>
                  <label className="text-xs text-zinc-500">
                    Pause
                    <Input
                      type="number"
                      min={15}
                      max={600}
                      className="mt-1 h-11 rounded-xl"
                      value={exercise.restSeconds}
                      onChange={(e) =>
                        updateExercise(day.tempId, exercise.tempId, {
                          restSeconds: Math.max(15, Number(e.target.value) || 90),
                        })
                      }
                    />
                  </label>
                </div>

                {advancedOpen && (
                  <div className="mt-2 space-y-2">
                    <label className="block text-xs text-zinc-500">
                      Gewicht kg
                      <Input
                        className="mt-1 h-11 rounded-xl"
                        inputMode="decimal"
                        value={exercise.setTargets[0]?.weightKg ?? ""}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          const weightKg = raw === "" ? null : Number(raw.replace(",", "."));
                          updateExercise(day.tempId, exercise.tempId, {
                            setTargets: exercise.setTargets.map((set) => ({
                              ...set,
                              weightKg: weightKg != null && Number.isFinite(weightKg) ? weightKg : null,
                            })),
                          });
                        }}
                      />
                    </label>
                    <label className="block text-xs text-zinc-500">
                      Notiz
                      <Input
                        className="mt-1 h-11 rounded-xl"
                        value={exercise.notes}
                        onChange={(e) =>
                          updateExercise(day.tempId, exercise.tempId, { notes: e.target.value })
                        }
                      />
                    </label>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <Button
            type="button"
            variant="outline"
            className="h-12 w-full rounded-2xl border-dashed"
            onClick={() => {
              setReplaceTarget(null);
              setPickerDayId(day.tempId);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Übung hinzufügen
          </Button>
        </section>
      ))}

      <Button
        type="button"
        variant="secondary"
        className="h-12 w-full rounded-2xl"
        disabled={draft.days.length >= MAX_CUSTOM_PLAN_DAYS}
        onClick={() =>
          setDraft((prev) => ({
            ...prev,
            days: [...prev.days, createEmptyDay(prev.days.length)],
          }))
        }
      >
        <Plus className="mr-2 h-4 w-4" />
        Trainingstag hinzufügen
      </Button>

      <button
        type="button"
        className={cn("text-sm font-medium", wMuted)}
        onClick={() => setAdvancedOpen((open) => !open)}
      >
        {advancedOpen ? "Erweiterte Einstellungen ausblenden" : "Erweiterte Einstellungen"}
      </button>
      {advancedOpen && (
        <div>
          <Label htmlFor="planDescription">Beschreibung</Label>
          <Input
            id="planDescription"
            className="mt-2 h-12 rounded-2xl"
            value={draft.description}
            onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          className="h-14 rounded-2xl text-base"
          disabled={!draft.name.trim() || saving}
          onClick={() => void persist(false)}
        >
          {saving ? "Speichert…" : "Trainingsplan speichern"}
        </Button>
        <Button
          variant="secondary"
          className="h-14 rounded-2xl text-base"
          disabled={!draft.name.trim() || saving}
          onClick={() => void persist(true)}
        >
          Speichern und starten
        </Button>
      </div>

      <ExercisePickerSheet
        open={Boolean(pickerDayId)}
        multiple={!replaceTarget}
        excludeIds={
          replaceTarget
            ? []
            : (pickerDay?.exercises.map((exercise) => exercise.exerciseLibraryId) ?? [])
        }
        onClose={() => {
          setPickerDayId(null);
          setReplaceTarget(null);
        }}
        onPick={(exercise) => {
          if (!pickerDayId) return;
          if (replaceTarget) {
            setDraft((prev) => ({
              ...prev,
              days: prev.days.map((day) =>
                day.tempId === replaceTarget.dayId
                  ? {
                      ...day,
                      exercises: day.exercises.map((item) =>
                        item.tempId === replaceTarget.tempId
                          ? {
                              ...item,
                              exerciseLibraryId: exercise.id,
                              name: exercise.name,
                              muscleGroup: exercise.muscleGroup,
                              equipment: exercise.equipment,
                            }
                          : item
                      ),
                    }
                  : day
              ),
            }));
            return;
          }
          addDaysExercises(pickerDayId, [exercise]);
        }}
        onPickBatch={(exercises) => {
          if (!pickerDayId) return;
          addDaysExercises(pickerDayId, exercises);
        }}
      />
    </div>
  );
}
