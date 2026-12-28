"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/use-debounce";
import { FullscreenPage } from "@/components/ui/fullscreen-page";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import { cn } from "@/lib/utils";
import {
  wChipOff,
  wChipOn,
  wInput,
  wMuted,
  wStickyBar,
  wTitle,
} from "@/lib/workout-ui";

const MUSCLES = [
  { value: "", label: "Alle" },
  { value: "CHEST", label: "Brust" },
  { value: "BACK", label: "Rücken" },
  { value: "SHOULDERS", label: "Schultern" },
  { value: "BICEPS", label: "Bizeps" },
  { value: "TRICEPS", label: "Trizeps" },
  { value: "LEGS", label: "Beine" },
  { value: "ABS", label: "Bauch" },
] as const;

const DIFFICULTIES = [
  { value: "", label: "Alle" },
  { value: "BEGINNER", label: "Anfänger" },
  { value: "INTERMEDIATE", label: "Mittel" },
  { value: "ADVANCED", label: "Advanced" },
] as const;

type Exercise = {
  id: string;
  slug: string;
  name: string;
  muscleGroup: string;
  difficulty: string;
  equipment: string;
  imageUrl?: string | null;
  description?: string;
  instructions?: string;
};

export default function ExercisePickPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 200);
  const [muscle, setMuscle] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  const searchUrl = useMemo(() => {
    const params = new URLSearchParams({ limit: "400", sort: "popularity" });
    if (debouncedQ) params.set("q", debouncedQ);
    if (muscle) params.set("muscle", muscle);
    if (difficulty) params.set("difficulty", difficulty);
    return `/api/exercises?${params}`;
  }, [debouncedQ, muscle, difficulty]);

  useEffect(() => {
    setLoading(true);
    fetch(searchUrl)
      .then((r) => r.json())
      .then((d) => {
        setExercises(d.exercises ?? []);
        setTotal(typeof d.total === "number" ? d.total : (d.exercises ?? []).length);
      })
      .finally(() => setLoading(false));
  }, [searchUrl]);

  const loadMore = () => {
    const params = new URLSearchParams(searchUrl.split("?")[1] ?? "");
    params.set("offset", String(exercises.length));
    fetch(`/api/exercises?${params}`)
      .then((r) => r.json())
      .then((d) => {
        const next = (d.exercises ?? []) as Exercise[];
        setExercises((prev) => {
          const seen = new Set(prev.map((row) => row.id));
          return [...prev, ...next.filter((row) => !seen.has(row.id))];
        });
        if (typeof d.total === "number") setTotal(d.total);
      })
      .catch(() => undefined);
  };

  return (
    <FullscreenPage title="Übung wählen" subtitle="Suche & Filter">
      <div className="max-w-lg mx-auto w-full pb-8">
        <div className={cn(wStickyBar, "sticky top-0 z-10 px-4 py-3")}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <Input
              placeholder="Übung suchen..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={cn("h-12 pl-12 rounded-xl", wInput)}
              autoFocus
            />
          </div>
          <div className="flex gap-2 mt-3 overflow-x-auto scrollbar-hide">
            {MUSCLES.map((m) => (
              <button
                key={m.value || "all"}
                type="button"
                onClick={() => setMuscle(m.value)}
                className={cn(
                  "shrink-0 min-h-11 rounded-full px-3.5 text-xs font-medium",
                  muscle === m.value ? wChipOn : wChipOff
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-2 overflow-x-auto scrollbar-hide">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.value || "all-d"}
                type="button"
                onClick={() => setDifficulty(d.value)}
                className={cn(
                  "shrink-0 min-h-11 rounded-full px-3.5 text-xs font-medium",
                  difficulty === d.value ? wChipOn : wChipOff
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 pt-3 space-y-2">
          {loading && (
            <p className={cn("text-center py-8 text-sm animate-pulse", wMuted)}>Lädt…</p>
          )}
          {!loading && exercises.length === 0 && (
            <p className={cn("text-center py-10 text-sm", wMuted)}>
              Keine Übungen gefunden. Filter zurücksetzen oder anders suchen.
            </p>
          )}
          {!loading &&
            exercises.map((ex) => {
              const open = openId === ex.id;
              return (
                <div key={ex.id} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : ex.id)}
                    aria-expanded={open}
                    className="w-full min-h-14 text-left card-premium p-3 active:scale-[0.99] duration-100 flex items-center gap-3"
                  >
                    <ExerciseVisual
                      name={ex.name}
                      slug={ex.slug}
                      muscleGroup={ex.muscleGroup}
                      imageUrl={ex.imageUrl}
                      equipment={ex.equipment}
                      variant="thumb"
                    />
                    <span className="min-w-0">
                      <span className={cn("font-semibold block", wTitle)}>{ex.name}</span>
                      <span className="text-xs text-zinc-500 mt-1 block">
                        {ex.muscleGroup} · {ex.difficulty} · {ex.equipment}
                      </span>
                    </span>
                  </button>
                  {open && (
                    <div className="card-premium p-3 space-y-2">
                      <ExerciseVisual
                        name={ex.name}
                        slug={ex.slug}
                        muscleGroup={ex.muscleGroup}
                        imageUrl={ex.imageUrl}
                        equipment={ex.equipment}
                        variant="detail"
                      />
                      {ex.description && <p className={cn("text-sm", wMuted)}>{ex.description}</p>}
                      {ex.instructions && (
                        <p className="text-sm whitespace-pre-line text-zinc-700 dark:text-zinc-300">{ex.instructions}</p>
                      )}
                      <button
                        type="button"
                        className="w-full min-h-11 rounded-xl bg-zinc-100 text-sm font-medium dark:bg-white/10"
                        onClick={() => router.push(`/workouts/exercises/${ex.id}`)}
                      >
                        Statistik öffnen
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          {!loading && exercises.length < total && (
            <button
              type="button"
              className="w-full min-h-11 rounded-xl border border-zinc-200 text-sm dark:border-zinc-700"
              onClick={loadMore}
            >
              Weitere Übungen laden
            </button>
          )}
        </div>
      </div>
    </FullscreenPage>
  );
}
