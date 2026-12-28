"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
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
import { GripVertical, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  defaultPlanSets,
  parsePlanSetTargets,
  serializePlanSetTargets,
  type PlanSetTarget,
} from "@/lib/plan-exercise-sets";
import { cn } from "@/lib/utils";
import { WORKOUT_INPUT_PLACEHOLDERS } from "@/lib/workout-input-placeholders";
import { parseReps, parseWeightKg, sanitizeRepsInput, sanitizeWeightInput } from "@/lib/workout-input";
import { ExerciseVisual } from "@/components/workout/exercise-visual";

const PlanSetInputs = memo(function PlanSetInputs({
  weightKg,
  reps,
  onCommit,
}: {
  weightKg: number | null;
  reps: number | null;
  onCommit: (patch: Partial<PlanSetTarget>) => void;
}) {
  const [weight, setWeight] = useState(weightKg == null ? "" : String(weightKg));
  const [repText, setRepText] = useState(reps == null ? "" : String(reps));
  const focused = useRef(false);

  useEffect(() => {
    if (focused.current) return;
    setWeight(weightKg == null ? "" : String(weightKg));
  }, [weightKg]);
  useEffect(() => {
    if (focused.current) return;
    setRepText(reps == null ? "" : String(reps));
  }, [reps]);

  return (
    <>
      <div className="flex items-center gap-1.5 min-w-0">
        <Input
          type="text"
          inputMode="decimal"
          placeholder={WORKOUT_INPUT_PLACEHOLDERS.weightKg}
          value={weight}
          onChange={(e) => setWeight(sanitizeWeightInput(e.target.value))}
          className="h-11 text-base tabular-nums keyboard-stable-input appearance-none"
          aria-label="Gewicht in Kilogramm"
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
            onCommit({ weightKg: parseWeightKg(weight) });
          }}
        />
        <span className="text-[10px] font-semibold text-zinc-500 shrink-0">KG</span>
      </div>
      <Input
        type="text"
        inputMode="numeric"
        placeholder={WORKOUT_INPUT_PLACEHOLDERS.reps}
        value={repText}
        onChange={(e) => {
          const next = sanitizeRepsInput(e.target.value);
          if (next === "" || Number(next) <= 100) setRepText(next);
        }}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={() => {
          focused.current = false;
          onCommit({ reps: parseReps(repText) });
        }}
        className="h-11 text-base tabular-nums keyboard-stable-input appearance-none"
        aria-label="Wiederholungen"
      />
    </>
  );
});

type Props = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: string;
  setTargets: unknown;
  onRemove: () => void;
  onReplace: () => void;
  onSaveSets: (sets: PlanSetTarget[]) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDuplicate?: () => void;
  restSeconds?: number;
  notes?: string | null;
  onSaveMeta?: (patch: { restSeconds?: number; notes?: string }) => void;
};

export const PlanExerciseSetsCard = memo(function PlanExerciseSetsCard({
  id,
  name,
  muscleGroup,
  targetSets,
  targetReps,
  setTargets,
  onRemove,
  onReplace,
  onSaveSets,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  restSeconds,
  notes,
  onSaveMeta,
}: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const [sets, setSets] = useState<PlanSetTarget[]>(() =>
    parsePlanSetTargets(setTargets, targetSets, targetReps)
  );

  useEffect(() => {
    setSets(parsePlanSetTargets(setTargets, targetSets, targetReps));
  }, [setTargets, targetSets, targetReps]);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const persist = useCallback(
    (next: PlanSetTarget[], immediate = false) => {
      const clean = serializePlanSetTargets(next);
      setSets(clean);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (immediate) {
        onSaveSets(clean);
        return;
      }
      saveTimer.current = setTimeout(() => onSaveSets(clean), 400);
    },
    [onSaveSets]
  );

  const updateSet = (index: number, patch: Partial<PlanSetTarget>) => {
    const next = sets.map((s, i) => (i === index ? { ...s, ...patch } : s));
    persist(next);
  };

  const addSet = () => {
    persist([...sets, { weightKg: null, reps: null }]);
  };

  const removeSet = (index: number) => {
    if (sets.length <= 1) return;
    persist(sets.filter((_, i) => i !== index), true);
  };

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-2xl border border-zinc-200 bg-white overflow-hidden mb-3 shadow-sm dark:border-zinc-800/90 dark:bg-zinc-900/70 dark:shadow-none",
        isDragging && "opacity-90 shadow-lg ring-1 ring-accent/20 dark:ring-white/15"
      )}
    >
      <div className="flex items-center gap-2 px-3 py-3 border-b border-zinc-100 dark:border-zinc-800/80">
        <button
          type="button"
          className="touch-none text-zinc-500 p-1 -ml-1"
          aria-label="Reihenfolge"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <ExerciseVisual name={name} muscleGroup={muscleGroup} variant="thumb" />
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold text-zinc-900 truncate dark:text-white">
            {name}
          </p>
          <p className="text-xs text-zinc-500">{muscleGroup}</p>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onMoveUp} title="Nach oben" disabled={!onMoveUp}>
          ↑
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onMoveDown} title="Nach unten" disabled={!onMoveDown}>
          ↓
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onDuplicate} title="Duplizieren" disabled={!onDuplicate}>
          ⧉
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onReplace} title="Ersetzen">
          <RefreshCw className="h-4 w-4 text-cyan-400" />
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} title="Übung löschen">
          <Trash2 className="h-4 w-4 text-red-400" />
        </Button>
      </div>

      <div className="px-3 py-2 space-y-2">
        <div className="grid grid-cols-[2.5rem_1fr_1fr_2.5rem] gap-2 text-[10px] uppercase tracking-wide text-zinc-500 px-0.5">
          <span>#</span>
          <span>Gewicht (kg)</span>
          <span>Wdh</span>
          <span />
        </div>

        {sets.map((set, index) => (
          <div
            key={`${id}-set-${index}`}
            className="grid grid-cols-[2.5rem_1fr_1fr_2.5rem] gap-2 items-center"
          >
            <span className="text-sm font-medium text-zinc-400 tabular-nums">
              {index + 1}
            </span>
            <PlanSetInputs
              weightKg={set.weightKg}
              reps={set.reps}
              onCommit={(patch) => updateSet(index, patch)}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0"
              disabled={sets.length <= 1}
              onClick={() => removeSet(index)}
              title="Satz löschen"
            >
              <Trash2 className="h-4 w-4 text-zinc-500" />
            </Button>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full h-11 mt-1 border-dashed border-zinc-700 text-zinc-300"
          onClick={addSet}
        >
          <Plus className="h-4 w-4 mr-2" />
          Satz hinzufügen
        </Button>
        {onSaveMeta && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="text-xs text-zinc-500">
              Pause (s)
              <Input
                type="number"
                className="mt-1 h-11"
                defaultValue={restSeconds ?? 90}
                onBlur={(event) => onSaveMeta({ restSeconds: Number(event.target.value) || 90 })}
              />
            </label>
            <label className="text-xs text-zinc-500">
              Notiz
              <Input
                className="mt-1 h-11"
                defaultValue={notes ?? ""}
                onBlur={(event) => onSaveMeta({ notes: event.target.value })}
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
});

export function createDefaultSetTargets() {
  return defaultPlanSets();
}

export type PlanDaySortableItem = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
  notes?: string | null;
  setTargets: unknown;
  libraryId: string;
};

type PlanDaySortableListProps = {
  exercises: PlanDaySortableItem[];
  onReorder: (activeId: string, overId: string) => void;
  onRemove: (id: string) => void;
  onReplace: (id: string, libraryId: string) => void;
  onSaveSets: (id: string, sets: PlanSetTarget[]) => void;
  onMove?: (id: string, direction: -1 | 1) => void;
  onDuplicate?: (id: string) => void;
  onSaveMeta?: (id: string, patch: { restSeconds?: number; notes?: string }) => void;
};

/** Isolated so @dnd-kit stays out of the plan-page initial chunk. */
export function PlanDaySortableList({
  exercises,
  onReorder,
  onRemove,
  onReplace,
  onSaveSets,
  onMove,
  onDuplicate,
  onSaveMeta,
}: PlanDaySortableListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onReorder(String(active.id), String(over.id));
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext
        items={exercises.map((e) => e.id)}
        strategy={verticalListSortingStrategy}
      >
        {exercises.length === 0 ? (
          <Card className="border-dashed border-zinc-700 bg-transparent">
            <CardContent className="py-12 text-center text-zinc-500">
              Noch keine Übungen — tippe auf „Übung hinzufügen“
            </CardContent>
          </Card>
        ) : (
          exercises.map((ex, index) => (
            <PlanExerciseSetsCard
              key={ex.id}
              id={ex.id}
              name={ex.name}
              muscleGroup={ex.muscleGroup}
              targetSets={ex.targetSets}
              targetReps={ex.targetReps}
              setTargets={ex.setTargets}
              restSeconds={ex.restSeconds}
              notes={ex.notes}
              onRemove={() => onRemove(ex.id)}
              onReplace={() => onReplace(ex.id, ex.libraryId)}
              onSaveSets={(sets) => onSaveSets(ex.id, sets)}
              onMoveUp={onMove && index > 0 ? () => onMove(ex.id, -1) : undefined}
              onMoveDown={onMove && index < exercises.length - 1 ? () => onMove(ex.id, 1) : undefined}
              onDuplicate={onDuplicate ? () => onDuplicate(ex.id) : undefined}
              onSaveMeta={onSaveMeta ? (patch) => onSaveMeta(ex.id, patch) : undefined}
            />
          ))
        )}
      </SortableContext>
    </DndContext>
  );
}
