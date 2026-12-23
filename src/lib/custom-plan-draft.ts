import {
  defaultPlanSets,
  repsSummaryFromSets,
  serializePlanSetTargets,
  type PlanSetTarget,
} from "@/lib/plan-exercise-sets";

export const CUSTOM_PLAN_DRAFT_KEY = "nexform-custom-plan-draft";
export const MAX_CUSTOM_PLAN_DAYS = 14;

export type CustomPlanDraftExercise = {
  tempId: string;
  exerciseLibraryId: string;
  name: string;
  muscleGroup: string;
  equipment?: string;
  targetReps: string;
  restSeconds: number;
  notes: string;
  setTargets: PlanSetTarget[];
};

export type CustomPlanDraftDay = {
  tempId: string;
  name: string;
  weekday: number | null;
  exercises: CustomPlanDraftExercise[];
};

export type CustomPlanDraft = {
  name: string;
  description: string;
  days: CustomPlanDraftDay[];
};

export type CustomPlanCreateExercise = {
  exerciseLibraryId: string;
  targetSets?: number;
  targetReps?: string;
  restSeconds?: number;
  notes?: string;
  setTargets?: PlanSetTarget[];
};

export type CustomPlanCreateDay = {
  name: string;
  description?: string;
  exercises?: CustomPlanCreateExercise[];
};

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyDay(index: number): CustomPlanDraftDay {
  return {
    tempId: newId("temp-day"),
    name: `Tag ${index + 1}`,
    weekday: null,
    exercises: [],
  };
}

export function createEmptyDraft(): CustomPlanDraft {
  return {
    name: "",
    description: "",
    days: [createEmptyDay(0)],
  };
}

export function createDraftExercise(input: {
  id: string;
  name: string;
  muscleGroup: string;
  equipment?: string;
}): CustomPlanDraftExercise {
  const setTargets = defaultPlanSets();
  return {
    tempId: newId("temp-ex"),
    exerciseLibraryId: input.id,
    name: input.name,
    muscleGroup: input.muscleGroup,
    equipment: input.equipment,
    targetReps: "8-12",
    restSeconds: 90,
    notes: "",
    setTargets,
  };
}

export function addExercisesToDay(
  day: CustomPlanDraftDay,
  exercises: Array<{ id: string; name: string; muscleGroup: string; equipment?: string }>
): CustomPlanDraftDay {
  const existing = new Set(day.exercises.map((ex) => ex.exerciseLibraryId));
  const next = [...day.exercises];
  for (const exercise of exercises) {
    if (existing.has(exercise.id)) continue;
    existing.add(exercise.id);
    next.push(createDraftExercise(exercise));
  }
  return { ...day, exercises: next };
}

export function moveDraftExercise(
  exercises: CustomPlanDraftExercise[],
  from: number,
  to: number
): CustomPlanDraftExercise[] {
  if (from === to || from < 0 || to < 0 || from >= exercises.length || to >= exercises.length) {
    return exercises;
  }
  const next = exercises.slice();
  const [item] = next.splice(from, 1);
  if (!item) return exercises;
  next.splice(to, 0, item);
  return next;
}

export function duplicateDraftDay(day: CustomPlanDraftDay): CustomPlanDraftDay {
  return {
    tempId: newId("temp-day"),
    name: `${day.name} Kopie`,
    weekday: null,
    exercises: day.exercises.map((exercise) => ({
      ...exercise,
      tempId: newId("temp-ex"),
      setTargets: exercise.setTargets.map((set) => ({ ...set })),
    })),
  };
}

export function serializeDraftForCreate(draft: CustomPlanDraft): {
  name: string;
  description?: string;
  days: CustomPlanCreateDay[];
} {
  const days = (draft.days.length > 0 ? draft.days : [createEmptyDay(0)]).map((day) => ({
    name: day.name.trim() || "Trainingstag",
    description: day.weekday != null ? `weekday:${day.weekday}` : undefined,
    exercises: day.exercises.map((exercise) => {
      const setTargets = serializePlanSetTargets(
        exercise.setTargets.length > 0 ? exercise.setTargets : defaultPlanSets()
      );
      return {
        exerciseLibraryId: exercise.exerciseLibraryId,
        targetSets: setTargets.length,
        targetReps: exercise.targetReps.trim() || repsSummaryFromSets(setTargets),
        restSeconds: exercise.restSeconds > 0 ? exercise.restSeconds : 90,
        notes: exercise.notes.trim() || undefined,
        setTargets,
      };
    }),
  }));

  return {
    name: draft.name.trim(),
    description: draft.description.trim() || undefined,
    days,
  };
}

export function readCustomPlanDraft(): CustomPlanDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CUSTOM_PLAN_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomPlanDraft;
    if (!parsed || !Array.isArray(parsed.days)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCustomPlanDraft(draft: CustomPlanDraft): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(CUSTOM_PLAN_DRAFT_KEY, JSON.stringify(draft));
}

export function clearCustomPlanDraft(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(CUSTOM_PLAN_DRAFT_KEY);
}