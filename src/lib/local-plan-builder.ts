export type PlanBuilderExercise = {
  id: string;
  slug: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  trainingCategory: string | null;
  trainingLocations: string[];
  movementPattern: string | null;
};

export type LocalPlanInput = {
  goal: "MUSCLE_GAIN" | "STRENGTH_GAIN" | "FAT_LOSS" | "RECOMP" | "GENERAL_FITNESS";
  experience: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PRO";
  strengthDays: number;
  durationMinutes: number;
  equipment: "GYM" | "HOME_GYM" | "DUMBBELLS_ONLY" | "CALISTHENICS";
  location: "GYM" | "HOME";
  upperDays: number;
  lowerDays: number;
  runDays: number;
  excluded: string[];
  preferredSlugs: string[];
  focusMuscles: string[];
};

export type LocalPlanExercise = {
  exerciseLibraryId: string;
  slug: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
  startWeightKg: null;
};

export type LocalPlanDay = {
  name: string;
  kind: "strength" | "run";
  estimatedMinutes: number;
  exercises: LocalPlanExercise[];
};

export type LocalPlanProposal = {
  ok: boolean;
  name: string;
  rationale: string[];
  warnings: string[];
  progression: string;
  days: LocalPlanDay[];
  alternatives: { forSlug: string; slug: string; name: string; exerciseLibraryId: string }[];
};

const UPPER = new Set(["CHEST", "BACK", "SHOULDERS", "BICEPS", "TRICEPS"]);
const LOWER = new Set(["LEGS", "CALVES", "ABS"]);

function allowedEquipment(mode: LocalPlanInput["equipment"]): Set<string> | null {
  if (mode === "GYM" || mode === "HOME_GYM") return null;
  if (mode === "DUMBBELLS_ONLY") return new Set(["DUMBBELL", "BODYWEIGHT", "NONE", "BAND"]);
  return new Set(["BODYWEIGHT", "NONE"]);
}

function matchesExclusion(exercise: PlanBuilderExercise, excluded: string[]): boolean {
  const hay = `${exercise.slug} ${exercise.name} ${exercise.movementPattern ?? ""}`.toLowerCase();
  return excluded.some((item) => item.trim() && hay.includes(item.trim().toLowerCase()));
}

function fitsLocation(exercise: PlanBuilderExercise, location: LocalPlanInput["location"]): boolean {
  if (exercise.trainingLocations.length === 0) return true;
  if (location === "HOME") {
    return exercise.trainingLocations.some((item) => item === "HOME" || item === "HOME_GYM" || item === "OUTDOOR");
  }
  return exercise.trainingLocations.includes("GYM") || exercise.trainingLocations.includes("HOME_GYM");
}

function prescription(goal: LocalPlanInput["goal"], experience: LocalPlanInput["experience"]) {
  const restSeconds = goal === "STRENGTH_GAIN" ? 120 : goal === "FAT_LOSS" ? 60 : 90;
  const targetReps = goal === "STRENGTH_GAIN" ? "4-6" : goal === "FAT_LOSS" ? "10-15" : "8-12";
  const targetSets = experience === "BEGINNER" ? 2 : 3;
  return { restSeconds, targetReps, targetSets };
}

function estimateMinutes(count: number, sets: number, restSeconds: number): number {
  return Math.round(count * sets * (0.75 + restSeconds / 60));
}

function pick(
  pool: PlanBuilderExercise[],
  muscles: Set<string>,
  used: Set<string>,
  preferred: Set<string>,
  limit: number
): PlanBuilderExercise[] {
  const ranked = pool
    .filter((exercise) => muscles.has(exercise.muscleGroup) && !used.has(exercise.id))
    .sort((a, b) => {
      const pref = Number(preferred.has(b.slug)) - Number(preferred.has(a.slug));
      if (pref !== 0) return pref;
      return a.slug.localeCompare(b.slug);
    });
  const chosen: PlanBuilderExercise[] = [];
  const seenMuscle = new Set<string>();
  for (const exercise of ranked) {
    if (chosen.length >= limit) break;
    if (seenMuscle.has(exercise.muscleGroup) && chosen.length < muscles.size) continue;
    chosen.push(exercise);
    seenMuscle.add(exercise.muscleGroup);
    used.add(exercise.id);
  }
  for (const exercise of ranked) {
    if (chosen.length >= limit) break;
    if (used.has(exercise.id)) continue;
    chosen.push(exercise);
    used.add(exercise.id);
  }
  return chosen;
}

export function buildLocalPlan(
  exercises: PlanBuilderExercise[],
  input: LocalPlanInput
): LocalPlanProposal {
  const warnings: string[] = [];
  const rationale: string[] = [];
  const equipment = allowedEquipment(input.equipment);
  const pool = exercises.filter((exercise) => {
    if (equipment && !equipment.has(exercise.equipment)) return false;
    if (!fitsLocation(exercise, input.location)) return false;
    if (matchesExclusion(exercise, input.excluded)) return false;
    return true;
  });

  if (pool.length < 4) {
    return {
      ok: false,
      name: "Kein passender Plan",
      rationale: [],
      warnings: [
        "Mit dieser Ausstattung und diesen Ausschlüssen bleiben zu wenige Übungen. Alternative: weniger Ausschlüsse oder Kurzhanteln beziehungsweise Studio.",
      ],
      progression: "",
      days: [],
      alternatives: [],
    };
  }

  const rx = prescription(input.goal, input.experience);
  const preferred = new Set(input.preferredSlugs);
  const used = new Set<string>();
  const days: LocalPlanDay[] = [];
  const strengthDays = Math.max(1, Math.min(6, input.strengthDays));
  const upperTarget = Math.max(0, input.upperDays);
  const lowerTarget = Math.max(0, input.lowerDays);
  const useUpperLower = upperTarget + lowerTarget === strengthDays && strengthDays > 0;

  for (let index = 0; index < strengthDays; index += 1) {
    const upper = useUpperLower ? index < upperTarget : index % 2 === 0 || strengthDays === 1;
    const muscles = useUpperLower
      ? upper
        ? UPPER
        : LOWER
      : strengthDays <= 2
        ? new Set([...UPPER, ...LOWER])
        : upper
          ? UPPER
          : LOWER;
    const maxExercises = input.durationMinutes <= 30 ? 4 : input.durationMinutes <= 45 ? 5 : 6;
    const chosen = pick(pool, muscles, used, preferred, maxExercises);
    while (
      chosen.length > 2 &&
      estimateMinutes(chosen.length, rx.targetSets, rx.restSeconds) > input.durationMinutes
    ) {
      const removed = chosen.pop();
      if (removed) used.delete(removed.id);
    }
    const estimated = estimateMinutes(chosen.length, rx.targetSets, rx.restSeconds);
    if (estimated > input.durationMinutes) {
      warnings.push(`${chosen.length} Übungen brauchen etwa ${estimated} Minuten inklusive Pausen.`);
    }
    days.push({
      name: useUpperLower ? (upper ? `Oberkörper ${index + 1}` : "Unterkörper") : `Ganzkörper ${index + 1}`,
      kind: "strength",
      estimatedMinutes: estimated,
      exercises: chosen.map((exercise) => ({
        exerciseLibraryId: exercise.id,
        slug: exercise.slug,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        targetSets: rx.targetSets,
        targetReps: rx.targetReps,
        restSeconds: rx.restSeconds,
        startWeightKg: null,
      })),
    });
  }

  const run = pool.find((exercise) => exercise.slug.includes("run") || exercise.trainingCategory === "CARDIO");
  for (let index = 0; index < input.runDays; index += 1) {
    days.push({
      name: `Lauf ${index + 1}`,
      kind: "run",
      estimatedMinutes: Math.min(40, input.durationMinutes),
      exercises: run
        ? [{
            exerciseLibraryId: run.id,
            slug: run.slug,
            name: run.name,
            muscleGroup: run.muscleGroup,
            targetSets: 1,
            targetReps: "20-40 min",
            restSeconds: 0,
            startWeightKg: null,
          }]
        : [],
    });
  }
  if (input.runDays > 0 && !run) {
    warnings.push("Keine passende Laufübung im Katalog. Die Lauftage bleiben ohne erfundene Belastung.");
  }

  const focus = input.focusMuscles.filter(Boolean);
  rationale.push(
    useUpperLower
      ? `${upperTarget} Oberkörpertage und ${lowerTarget} Unterkörpertag, damit die Erholung zwischen gleichen Muskelgruppen bleibt.`
      : `${strengthDays} Trainingstage mit dem vorhandenen Katalog.`
  );
  rationale.push(`Satzpause ${rx.restSeconds} Sekunden, Wiederholungen ${rx.targetReps}.`);
  rationale.push("Startgewichte bleiben leer, solange keine eigene Trainingshistorie vorliegt.");
  if (focus.length > 0) rationale.push(`Schwerpunkt: ${focus.join(", ")}.`);
  if (input.runDays > 0) rationale.push(`${input.runDays} Läufe bleiben eigene Tage und ersetzen kein Krafttraining.`);

  const alternatives = days
    .flatMap((day) => day.exercises)
    .slice(0, 4)
    .flatMap((exercise) => {
      const replacement = pool.find(
        (candidate) => candidate.muscleGroup === exercise.muscleGroup && candidate.id !== exercise.exerciseLibraryId
      );
      if (!replacement) return [];
      return [{
        forSlug: exercise.slug,
        slug: replacement.slug,
        name: replacement.name,
        exerciseLibraryId: replacement.id,
      }];
    });

  return {
    ok: days.some((day) => day.kind === "strength" && day.exercises.length > 0),
    name: "Persönlicher Plan",
    rationale,
    warnings,
    progression: "Wenn alle Sätze die obere Wiederholungsgrenze erreichen, beim nächsten Mal die Last erhöhen oder eine Wiederholung ergänzen.",
    days,
    alternatives,
  };
}
