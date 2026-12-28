"use client";

import { memo } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, RefreshCw, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import { cn } from "@/lib/utils";
import { wTitle } from "@/lib/workout-ui";
import type { CustomPlanDraftExercise } from "@/lib/custom-plan-draft";

type Props = {
  exercises: CustomPlanDraftExercise[];
  advancedOpen: boolean;
  onReorder: (from: number, to: number) => void;
  onReplace: (tempId: string) => void;
  onRemove: (tempId: string) => void;
  onUpdate: (tempId: string, patch: Partial<CustomPlanDraftExercise>) => void;
};

function SortableExerciseCard({
  exercise,
  advancedOpen,
  onReplace,
  onRemove,
  onUpdate,
}: {
  exercise: CustomPlanDraftExercise;
  advancedOpen: boolean;
  onReplace: () => void;
  onRemove: () => void;
  onUpdate: (patch: Partial<CustomPlanDraftExercise>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: exercise.tempId,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "rounded-2xl border border-zinc-200 p-3 dark:border-white/10",
        isDragging && "z-10 opacity-90 shadow-lg ring-1 ring-accent/30"
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-1 flex h-11 w-8 shrink-0 touch-none items-center justify-center text-zinc-400"
          aria-label="Übung verschieben"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <ExerciseVisual
          name={exercise.name}
          muscleGroup={exercise.muscleGroup ?? "CHEST"}
          variant="thumb"
          compact
        />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className={cn("text-sm font-semibold leading-snug", wTitle)}>{exercise.name}</p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {exercise.setTargets.length} × {exercise.targetReps}
            {exercise.muscleGroup ? ` · ${exercise.muscleGroup}` : ""}
          </p>
        </div>
      </div>
      <div className="mt-2 flex justify-end gap-1">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 dark:border-white/10"
          onClick={onReplace}
          aria-label="Übung tauschen"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 text-rose-600 dark:border-white/10"
          onClick={onRemove}
          aria-label="Übung entfernen"
        >
          <Trash2 className="h-4 w-4" />
        </button>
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
              onUpdate({ setTargets: next });
            }}
          />
        </label>
        <label className="text-xs text-zinc-500">
          Wdh.
          <Input
            className="mt-1 h-11 rounded-xl"
            value={exercise.targetReps}
            onChange={(e) => onUpdate({ targetReps: e.target.value })}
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
              onUpdate({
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
                onUpdate({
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
              onChange={(e) => onUpdate({ notes: e.target.value })}
            />
          </label>
        </div>
      )}
    </li>
  );
}

export const CustomPlanDayExercises = memo(function CustomPlanDayExercises({
  exercises,
  advancedOpen,
  onReorder,
  onReplace,
  onRemove,
  onUpdate,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = exercises.findIndex((item) => item.tempId === active.id);
    const to = exercises.findIndex((item) => item.tempId === over.id);
    if (from < 0 || to < 0) return;
    onReorder(from, to);
  }

  if (exercises.length === 0) return null;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={exercises.map((item) => item.tempId)} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {exercises.map((exercise) => (
            <SortableExerciseCard
              key={exercise.tempId}
              exercise={exercise}
              advancedOpen={advancedOpen}
              onReplace={() => onReplace(exercise.tempId)}
              onRemove={() => onRemove(exercise.tempId)}
              onUpdate={(patch) => onUpdate(exercise.tempId, patch)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
});
