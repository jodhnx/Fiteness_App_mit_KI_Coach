"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { WorkoutBackLink } from "@/components/workout/workout-back-link";
import { Input } from "@/components/ui/input";
import { useExerciseLibrarySearch, type LibraryExercise } from "@/hooks/use-exercise-library-search";
import { cn } from "@/lib/utils";
import {
  wCard,
  wChipOff,
  wChipOn,
  wInput,
  wMuted,
  wStatMini,
  wTitle,
} from "@/lib/workout-ui";
import { ChevronRight, Dumbbell, Search, Star, Clock } from "lucide-react";
import { ExerciseVisual } from "@/components/workout/exercise-visual";

const MUSCLES = [
  { id: "", label: "Alle" },
  { id: "CHEST", label: "Brust" },
  { id: "BACK", label: "Rücken" },
  { id: "SHOULDERS", label: "Schultern" },
  { id: "BICEPS", label: "Bizeps" },
  { id: "TRICEPS", label: "Trizeps" },
  { id: "FOREARMS", label: "Unterarme" },
  { id: "ABS", label: "Bauch" },
  { id: "LEGS", label: "Beine" },
  { id: "CALVES", label: "Waden" },
  { id: "CARDIO", label: "Ganzkörper" },
] as const;

const DIFFICULTY_DE: Record<string, string> = {
  BEGINNER: "Anfänger",
  INTERMEDIATE: "Mittel",
  ADVANCED: "Fortgeschritten",
};

const EQUIPMENT_DE: Record<string, string> = {
  BARBELL: "Langhantel",
  DUMBBELL: "Kurzhantel",
  MACHINE: "Maschine",
  CABLE: "Kabelzug",
  BODYWEIGHT: "Körpergewicht",
  KETTLEBELL: "Kettlebell",
  BAND: "Band",
  OTHER: "Sonstiges",
};

type Tab = "all" | "favorites" | "recent" | "frequent" | "custom";

export default function ExercisesPage() {
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState("");
  const [equipment, setEquipment] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [recent, setRecent] = useState<LibraryExercise[]>([]);
  const [favorites, setFavorites] = useState<LibraryExercise[]>([]);
  const [listsLoading, setListsLoading] = useState(false);
  const [selected, setSelected] = useState<LibraryExercise | null>(null);

  const isSearching = search.trim().length > 0;

  const {
    exercises: searchResults,
    loading: searchLoading,
    loadMore: loadMoreSearch,
    hasMore: searchHasMore,
    error: searchError,
  } = useExerciseLibrarySearch(
    search,
    { muscle: muscle || undefined, equipment: equipment || undefined },
    { limit: 400, enabled: isSearching, debounceMs: 150 }
  );

  const {
    exercises: browseResults,
    loading: browseLoading,
    loadMore: loadMoreBrowse,
    hasMore: browseHasMore,
    error: browseError,
  } = useExerciseLibrarySearch(
    "",
    { muscle: muscle || undefined, equipment: equipment || undefined },
    { limit: 400, enabled: (tab === "all" || tab === "frequent" || tab === "custom") && !isSearching, debounceMs: 0 }
  );

  const loadLists = useCallback(async () => {
    setListsLoading(true);
    try {
      const [recentRes, favRes] = await Promise.all([
        fetch("/api/exercises/recent", { credentials: "include" }),
        fetch("/api/exercises?favorites=1", { credentials: "include" }),
      ]);
      const [recentData, favData] = await Promise.all([recentRes.json(), favRes.json()]);
      setRecent((recentData.exercises ?? []) as LibraryExercise[]);
      setFavorites((favData.exercises ?? []) as LibraryExercise[]);
    } catch {
      /* empty */
    } finally {
      setListsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  const toggleFavorite = useCallback(
    async (ex: LibraryExercise) => {
      const isFav = favorites.some((f) => f.id === ex.id);
      try {
        const res = isFav
          ? await fetch(
              `/api/exercises/favorites?exerciseLibraryId=${encodeURIComponent(ex.id)}`,
              { method: "DELETE", credentials: "include" }
            )
          : await fetch("/api/exercises/favorites", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ exerciseLibraryId: ex.id }),
            });
        if (!res.ok) return;
        await loadLists();
      } catch {
        /* ignore */
      }
    },
    [favorites, loadLists]
  );

  const list = useMemo(() => {
    let rows: LibraryExercise[];
    if (isSearching) {
      if (tab === "favorites") {
        const ids = new Set(favorites.map((f) => f.id));
        rows = searchResults.filter((e) => ids.has(e.id));
      } else if (tab === "recent") {
        const ids = new Set(recent.map((f) => f.id));
        rows = searchResults.filter((e) => ids.has(e.id));
      } else {
        rows = searchResults;
      }
    } else if (tab === "favorites") {
      rows = favorites;
    } else if (tab === "recent") {
      rows = recent;
    } else if (tab === "frequent") {
      rows = [...browseResults].sort((a, b) => b.popularity - a.popularity);
    } else if (tab === "custom") {
      rows = browseResults.filter((e) => (e.slug ?? "").startsWith("custom-"));
    } else {
      rows = browseResults;
    }
    if (tab !== "all" || !isSearching) {
      if (muscle) rows = rows.filter((e) => e.muscleGroup === muscle);
      if (equipment) rows = rows.filter((e) => e.equipment === equipment);
    }
    return rows;
  }, [isSearching, searchResults, tab, favorites, recent, browseResults, muscle, equipment]);

  const loading = isSearching ? searchLoading : tab === "all" ? browseLoading : listsLoading;
  const loadError = isSearching ? searchError : tab === "all" ? browseError : null;

  const tabs: { id: Tab; label: string; icon: typeof Star }[] = [
    { id: "all", label: "Alle", icon: Dumbbell },
    { id: "favorites", label: "Favoriten", icon: Star },
    { id: "recent", label: "Zuletzt", icon: Clock },
    { id: "frequent", label: "Häufig", icon: Dumbbell },
    { id: "custom", label: "Eigene", icon: Star },
  ];

  return (
    <div className="space-y-4 max-w-lg mx-auto pb-28">
      <WorkoutBackLink />
      <div>
        <h1 className={cn("text-2xl font-bold flex items-center gap-2", wTitle)}>
          <Dumbbell className="h-7 w-7 text-rose-400" />
          Übungen
        </h1>
        <p className={cn("text-sm mt-1", wMuted)}>Exercise Hub · Bibliothek & Details</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
        <Input
          placeholder="Exercise suchen"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={cn("h-12 pl-10 rounded-2xl", wInput)}
          aria-label="Exercise suchen"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {MUSCLES.map((m) => (
          <button
            key={m.id || "all"}
            type="button"
            onClick={() => setMuscle(m.id)}
            className={cn(
              "rounded-full min-h-11 px-3 text-xs font-medium whitespace-nowrap shrink-0",
              muscle === m.id ? wChipOn : wChipOff
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setEquipment("")}
          className={cn(
            "rounded-full min-h-11 px-3 text-xs font-medium whitespace-nowrap shrink-0",
            equipment === "" ? wChipOn : wChipOff
          )}
        >
          Equipment
        </button>
        {Object.entries(EQUIPMENT_DE).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setEquipment(id === equipment ? "" : id)}
            className={cn(
              "rounded-full min-h-11 px-3 text-xs font-medium whitespace-nowrap shrink-0",
              equipment === id ? wChipOn : wChipOff
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium",
                tab === t.id
                  ? "bg-rose-500/20 text-rose-700 border border-rose-500/30 dark:text-rose-300"
                  : wChipOff
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

      <div className="space-y-2">
        {(loading || (!loadError && list.length === 0 && tab === "all" && !isSearching)) && list.length === 0 && (
          <p className={cn("text-sm text-center py-8", wMuted)}>Lädt…</p>
        )}
        {!loading && loadError && list.length === 0 && (
          <p className={cn("text-sm text-center py-8", wMuted)}>{loadError}</p>
        )}
        {!loading && !loadError && list.length === 0 && (tab !== "all" || isSearching) && (
          <p className={cn("text-sm text-center py-8", wMuted)}>
            {tab === "favorites"
              ? "Noch keine Favoriten — öffne eine Übung und merke sie."
              : tab === "recent"
                ? "Noch keine zuletzt verwendeten Übungen."
                : "Keine Übungen gefunden"}
          </p>
        )}
        {list.map((ex) => {
          const open = selected?.id === ex.id;
          return (
            <div key={ex.id} className="space-y-2">
              <button
                type="button"
                onClick={() => setSelected(open ? null : ex)}
                aria-expanded={open}
                className={cn(
                  "w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left border transition-colors active:scale-[0.98]",
                  open
                    ? "border-zinc-300 bg-zinc-100 dark:border-white/20 dark:bg-zinc-800/80"
                    : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
                )}
              >
                <ExerciseVisual
                  name={ex.name}
                  slug={ex.slug}
                  muscleGroup={ex.muscleGroup}
                  imageUrl={ex.imageUrl}
                  equipment={ex.equipment}
                  variant="thumb"
                />
                <div className="min-w-0 flex-1">
                  <p className={cn("font-semibold truncate", wTitle)}>{ex.name}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {MUSCLES.find((m) => m.id === ex.muscleGroup)?.label ?? ex.muscleGroup}
                    {" · "}
                    {EQUIPMENT_DE[ex.equipment] ?? ex.equipment}
                  </p>
                </div>
                <ChevronRight className={cn("h-5 w-5 text-zinc-400 dark:text-zinc-600 shrink-0 transition-transform", open && "rotate-90")} />
              </button>
              {open && (
                <div className={cn(wCard, "p-4 space-y-3 border-zinc-200 dark:border-white/[0.1]")}>
                  <ExerciseVisual
                    name={ex.name}
                    slug={ex.slug}
                    muscleGroup={ex.muscleGroup}
                    imageUrl={ex.imageUrl}
                    equipment={ex.equipment}
                    variant="detail"
                  />
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <InfoRow label="Zielmuskel" value={ex.muscleGroup} />
                    <InfoRow
                      label="Schwierigkeit"
                      value={DIFFICULTY_DE[ex.difficulty] ?? ex.difficulty}
                    />
                    <InfoRow
                      label="Equipment"
                      value={EQUIPMENT_DE[ex.equipment] ?? ex.equipment}
                    />
                    <InfoRow label="Genutzt" value={`${ex.popularity}×`} />
                  </div>
                  {ex.description && <p className={cn("text-sm", wMuted)}>{ex.description}</p>}
                  {ex.instructions && (
                    <p className="text-sm whitespace-pre-line text-zinc-700 dark:text-zinc-300">{ex.instructions}</p>
                  )}
                  <Link href={`/workouts/exercises/${ex.id}`}>
                    <span className="flex items-center justify-center gap-1 w-full h-11 rounded-xl bg-zinc-100 text-zinc-900 text-sm font-medium dark:bg-white/10 dark:text-white">
                      Ausführung & Statistik
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="w-full min-h-11 rounded-xl border border-amber-500/30 bg-amber-500/10 text-sm font-medium text-amber-800 dark:text-amber-200"
                    onClick={() => void toggleFavorite(ex)}
                  >
                    {favorites.some((f) => f.id === ex.id)
                      ? "Aus Favoriten entfernen"
                      : "Zu Favoriten hinzufügen"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {tab === "all" && (isSearching ? searchHasMore : browseHasMore) && (
          <button
            type="button"
            className="w-full min-h-11 rounded-xl border border-zinc-200 text-sm dark:border-zinc-700"
            onClick={() => (isSearching ? loadMoreSearch() : loadMoreBrowse())}
          >
            Weitere Übungen laden
          </button>
        )}
      </div>
    </div>
  );
}


function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={wStatMini}>
      <p className="text-[10px] text-zinc-500 uppercase">{label}</p>
      <p className={cn("font-medium text-sm", wTitle)}>{value}</p>
    </div>
  );
}
