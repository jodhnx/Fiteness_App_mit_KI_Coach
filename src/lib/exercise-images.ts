import mapping from "@/data/exercise-image-map.json";

export type ExerciseImageRecord = {
  slug: string;
  name: string;
  thumb: string;
  start: string;
  end: string;
  source: string;
  matchedName: string | null;
};

const BY_SLUG = mapping as Record<string, ExerciseImageRecord>;

const BY_NAME = new Map<string, ExerciseImageRecord>();
for (const row of Object.values(BY_SLUG)) {
  BY_NAME.set(row.name.trim().toLowerCase(), row);
}

export function getExerciseImages(input: {
  slug?: string | null;
  name?: string | null;
}): ExerciseImageRecord | null {
  if (input.slug && BY_SLUG[input.slug]) return BY_SLUG[input.slug];
  if (input.name) {
    const hit = BY_NAME.get(input.name.trim().toLowerCase());
    if (hit) return hit;
  }
  return null;
}

export function resolveExerciseThumb(input: {
  slug?: string | null;
  name?: string | null;
  imageUrl?: string | null;
}): string | null {
  return getExerciseImages(input)?.thumb ?? null;
}

export function withResolvedExerciseImage<T extends { slug?: string | null; name?: string | null; imageUrl?: string | null }>(
  exercise: T
): T {
  const thumb = resolveExerciseThumb(exercise);
  return thumb ? { ...exercise, imageUrl: thumb } : { ...exercise, imageUrl: null };
}

export function exerciseImageCoverage() {
  return {
    mapped: Object.keys(BY_SLUG).length,
  };
}
