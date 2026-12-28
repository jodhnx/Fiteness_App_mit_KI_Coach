import mapping from "@/data/exercise-image-map.json";
import catalog from "@/data/workout-guide-catalog.json";
import { resolveCatalogSlug } from "@/lib/exercise-slug";

export type ExerciseImageRecord = {
  slug: string;
  name: string;
  thumb: string;
  start: string;
  end: string;
  frames?: string[];
  source: string;
  matchedName: string | null;
};

type CatalogRow = {
  slug: string;
  name: string;
  nameEn: string;
  thumb: string;
  frames: string[];
};

const GUIDE = catalog as CatalogRow[];
const GUIDE_BY_SLUG = new Map(GUIDE.map((row) => [row.slug, row]));
const GUIDE_BY_NAME = new Map<string, CatalogRow>();
for (const row of GUIDE) {
  GUIDE_BY_NAME.set(row.name.trim().toLowerCase(), row);
  GUIDE_BY_NAME.set(row.nameEn.trim().toLowerCase(), row);
}

const BY_SLUG = mapping as Record<string, ExerciseImageRecord>;
const BY_NAME = new Map<string, ExerciseImageRecord>();
for (const row of Object.values(BY_SLUG)) {
  BY_NAME.set(row.name.trim().toLowerCase(), row);
}

function fromGuide(row: CatalogRow): ExerciseImageRecord {
  return {
    slug: row.slug,
    name: row.name,
    thumb: row.thumb,
    start: row.frames[0] ?? row.thumb,
    end: row.frames[2] ?? row.thumb,
    frames: row.frames,
    source: "workout-guide",
    matchedName: row.nameEn,
  };
}

export function getExerciseImages(input: {
  slug?: string | null;
  name?: string | null;
}): ExerciseImageRecord | null {
  if (input.slug) {
    const resolved = resolveCatalogSlug(input.slug);
    const guide = GUIDE_BY_SLUG.get(resolved) ?? GUIDE_BY_SLUG.get(input.slug);
    if (guide) return fromGuide(guide);
  }
  if (input.name) {
    const guide = GUIDE_BY_NAME.get(input.name.trim().toLowerCase());
    if (guide) return fromGuide(guide);
    if (input.name.toLowerCase().includes("kurzhantelcurl")) {
      const curl = GUIDE_BY_SLUG.get("bicep-curl");
      if (curl) return fromGuide(curl);
    }
  }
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
  return getExerciseImages(input)?.thumb ?? input.imageUrl ?? null;
}

export function withResolvedExerciseImage<
  T extends { slug?: string | null; name?: string | null; imageUrl?: string | null },
>(exercise: T): T {
  const thumb = resolveExerciseThumb(exercise);
  return thumb ? { ...exercise, imageUrl: thumb } : { ...exercise, imageUrl: null };
}

export function exerciseImageCoverage() {
  return {
    mapped: GUIDE.length,
    frames: GUIDE.length * 3,
  };
}
