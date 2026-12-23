/**
 * Custom plan draft helpers: add, dedupe, move, serialize.
 * Run: npx tsx scripts/test-custom-plan-draft.ts
 */

import {
  addExercisesToDay,
  createEmptyDay,
  createEmptyDraft,
  duplicateDraftDay,
  moveDraftExercise,
  serializeDraftForCreate,
} from "../src/lib/custom-plan-draft";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const day = createEmptyDay(0);
const withExercises = addExercisesToDay(day, [
  { id: "ex-1", name: "Brustpresse", muscleGroup: "CHEST" },
  { id: "ex-2", name: "Latzug", muscleGroup: "BACK" },
  { id: "ex-1", name: "Brustpresse", muscleGroup: "CHEST" },
]);
assert(withExercises.exercises.length === 2, "duplicates must be skipped");

const moved = moveDraftExercise(withExercises.exercises, 0, 1);
assert(moved[0]?.exerciseLibraryId === "ex-2", "move should swap order");

const copy = duplicateDraftDay(withExercises);
assert(copy.tempId !== withExercises.tempId, "duplicated day needs a new temp id");
assert(copy.exercises[0]?.tempId !== withExercises.exercises[0]?.tempId, "duplicated exercises need new temp ids");

const payload = serializeDraftForCreate({
  ...createEmptyDraft(),
  name: "Oberkörper / Unterkörper",
  days: [withExercises],
});
assert(payload.name === "Oberkörper / Unterkörper", "plan name must serialize");
assert(payload.days[0]?.exercises?.length === 2, "exercises must persist in payload");
assert(payload.days[0]?.exercises?.[0]?.targetReps === "8-12", "default rep range must serialize");

console.log("custom plan draft tests passed");
