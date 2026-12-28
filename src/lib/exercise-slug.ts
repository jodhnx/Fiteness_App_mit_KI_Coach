import legacy from "@/data/exercise-legacy-slugs.json";

const LEGACY = legacy as Record<string, string>;

export function resolveCatalogSlug(slug: string): string {
  return LEGACY[slug] ?? slug;
}

export function catalogSlugCandidates(slug: string): string[] {
  const resolved = resolveCatalogSlug(slug);
  return resolved === slug ? [slug] : [slug, resolved];
}
