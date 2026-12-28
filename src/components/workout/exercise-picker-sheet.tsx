"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X, Search, Star, Clock, Check, Dumbbell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useExerciseLibrarySearch, type LibraryExercise } from "@/hooks/use-exercise-library-search";
import { cn } from "@/lib/utils";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import { MuscleMap } from "@/components/workout/muscle-map";
import { FILTER_MUSCLE_TO_GROUP } from "@/lib/muscle-map";
import {
  getExercisePickerListsCache,
  setExercisePickerListsCache,
} from "@/lib/exercise-picker-cache";

type Tab = "all" | "favorites" | "recent" | "frequent" | "custom";

const LISTS_TTL_MS = 120_000;

const MUSCLES = [
  { value: "", label: "Alle Muskeln" },
  { value: "CHEST", label: "Brust" },
  { value: "BACK", label: "Rücken" },
  { value: "SHOULDERS", label: "Schultern" },
  { value: "BICEPS", label: "Bizeps" },
  { value: "TRICEPS", label: "Trizeps" },
  { value: "FOREARMS", label: "Unterarme" },
  { value: "ABS", label: "Bauch" },
  { value: "LEGS", label: "Beine" },
  { value: "CALVES", label: "Waden" },
  { value: "CARDIO", label: "Ganzkörper" },
] as const;

const DIFFICULTY = [
  { value: "", label: "Alle Level" },
  { value: "BEGINNER", label: "Anfänger" },
  { value: "INTERMEDIATE", label: "Fortgeschritten" },
  { value: "ADVANCED", label: "Erfahren" },
] as const;

const EQUIPMENT = [
  { value: "", label: "Alles Equipment" },
  { value: "BARBELL", label: "Langhantel" },
  { value: "DUMBBELL", label: "Kurzhantel" },
  { value: "CABLE", label: "Kabel" },
  { value: "MACHINE", label: "Maschine" },
  { value: "BODYWEIGHT", label: "Körpergewicht" },
  { value: "KETTLEBELL", label: "Kettlebell" },
  { value: "BAND", label: "Band" },
  { value: "OTHER", label: "Sonstiges" },
] as const;

type Props = {
  open: boolean;
  onClose: () => void;
  onPick: (exercise: LibraryExercise) => void;
  onPickBatch?: (exercises: LibraryExercise[]) => void;
  excludeIds?: string[];
  multiple?: boolean;
};

function matchesFilters(
  ex: LibraryExercise,
  search: string,
  muscle: string,
  equipment: string
): boolean {
  if (muscle && ex.muscleGroup !== muscle) return false;
  if (equipment && ex.equipment !== equipment) return false;
  if (search && !ex.name.toLowerCase().includes(search.toLowerCase())) return false;
  return true;
}

function ExerciseRow({
  ex,
  disabled,
  selected,
  onToggle,
}: {
  ex: LibraryExercise;
  disabled?: boolean;
  selected?: boolean;
  onToggle: (ex: LibraryExercise) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onToggle(ex)}
      className={cn(
        "w-full flex items-center rounded-2xl px-3 py-3 text-left [content-visibility:auto] [contain-intrinsic-size:72px]",
        disabled
          ? "opacity-40 bg-zinc-100 dark:bg-zinc-900/40"
          : selected
            ? "bg-accent/10 border border-accent/40"
            : "bg-white border border-zinc-200 shadow-sm hover:border-accent/40 dark:bg-zinc-900/80 dark:border-white/5 dark:shadow-none dark:hover:border-cyan-500/30"
      )}
    >
      <ExerciseVisual
        name={ex.name}
        slug={ex.slug}
        muscleGroup={ex.muscleGroup}
        imageUrl={ex.imageUrl}
        equipment={ex.equipment}
        variant="thumb"
        className="mr-3"
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-zinc-900 truncate dark:text-white">{ex.name}</p>
        <p className="text-xs text-zinc-500 mt-0.5 truncate">
          {MUSCLES.find((m) => m.value === ex.muscleGroup)?.label ?? ex.muscleGroup}
          {ex.equipment ? ` · ${EQUIPMENT.find((item) => item.value === ex.equipment)?.label ?? ex.equipment}` : ""}
        </p>
      </div>
      {disabled ? (
        <span className="text-[10px] text-zinc-500 shrink-0 ml-2">Im Plan</span>
      ) : (
        <span
          className={cn(
            "ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
            selected
              ? "border-accent bg-accent text-white"
              : "border-zinc-300 text-transparent dark:border-zinc-600"
          )}
          aria-hidden
        >
          <Check className="h-4 w-4" />
        </span>
      )}
    </button>
  );
}

export function ExercisePickerSheet({
  open,
  onClose,
  onPick,
  onPickBatch,
  excludeIds = [],
  multiple = false,
}: Props) {
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState("");
  const [equipment, setEquipment] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [selected, setSelected] = useState<LibraryExercise[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const scrollTopRef = useRef(0);
  const seed = getExercisePickerListsCache() as {
    recent: LibraryExercise[];
    favorites: LibraryExercise[];
    frequent: LibraryExercise[];
    loadedAt: number;
  } | null;
  const [recent, setRecent] = useState<LibraryExercise[]>(seed?.recent ?? []);
  const [favorites, setFavorites] = useState<LibraryExercise[]>(seed?.favorites ?? []);
  const [frequent, setFrequent] = useState<LibraryExercise[]>(seed?.frequent ?? []);
  const [showBodyMap, setShowBodyMap] = useState(false);

  const exclude = useMemo(() => new Set(excludeIds), [excludeIds]);
  const selectedIds = useMemo(() => new Set(selected.map((ex) => ex.id)), [selected]);

  useBodyScrollLock(open);

  const catalogEnabled = open && (tab === "all" || tab === "custom" || tab === "frequent" || search.trim().length > 0 || Boolean(muscle) || Boolean(equipment) || Boolean(difficulty));
  const {
    exercises: catalogResults,
    loading: catalogLoading,
    loadMore,
    hasMore,
    loadingMore,
  } = useExerciseLibrarySearch(
    search,
    { muscle: muscle || undefined, equipment: equipment || undefined, difficulty: difficulty || undefined },
    { limit: 400, enabled: catalogEnabled, debounceMs: 150, compact: true }
  );

  const loadLists = useCallback(async () => {
    const listsCache = getExercisePickerListsCache() as {
      recent: LibraryExercise[];
      favorites: LibraryExercise[];
      frequent: LibraryExercise[];
      loadedAt: number;
    } | null;
    if (listsCache && Date.now() - listsCache.loadedAt < LISTS_TTL_MS) {
      setRecent(listsCache.recent);
      setFavorites(listsCache.favorites);
      setFrequent(listsCache.frequent ?? []);
      return;
    }

    try {
      const [recentRes, favRes, popRes] = await Promise.all([
        fetch("/api/exercises/recent", { credentials: "include" }),
        fetch("/api/exercises?favorites=1", { credentials: "include" }),
        fetch("/api/exercises?sort=popularity&limit=30", { credentials: "include" }),
      ]);
      const [recentData, favData, popData] = await Promise.all([
        recentRes.json(),
        favRes.json(),
        popRes.json(),
      ]);
      const nextRecent = (recentData.exercises ?? []) as LibraryExercise[];
      const nextFavorites = (favData.exercises ?? []) as LibraryExercise[];
      const nextFrequent = (popData.exercises ?? []) as LibraryExercise[];
      setExercisePickerListsCache({
        recent: nextRecent,
        favorites: nextFavorites,
        frequent: nextFrequent,
        loadedAt: Date.now(),
      });
      setRecent(nextRecent);
      setFavorites(nextFavorites);
      setFrequent(nextFrequent);
    } catch {
      /* keep empty */
    }
  }, []);

  useEffect(() => {
    if (open) void loadLists();
  }, [open, loadLists]);

  useEffect(() => {
    if (!open) {
      setSearch("");
      setTab("all");
      setMuscle("");
      setEquipment("");
      setDifficulty("");
      setSelected([]);
    }
  }, [open]);

  const handleToggle = useCallback(
    (ex: LibraryExercise) => {
      if (exclude.has(ex.id)) return;
      if (!multiple) {
        onPick(ex);
        onClose();
        return;
      }
      setSelected((prev) =>
        prev.some((item) => item.id === ex.id)
          ? prev.filter((item) => item.id !== ex.id)
          : [...prev, ex]
      );
    },
    [exclude, multiple, onPick, onClose]
  );

  function confirmSelection() {
    if (selected.length === 0) return;
    if (onPickBatch) onPickBatch(selected);
    else selected.forEach((exercise) => onPick(exercise));
    onClose();
  }

  const isSearching = search.trim().length > 0;
  const source =
    tab === "favorites" && !isSearching && !muscle && !equipment && !difficulty
      ? favorites
      : tab === "recent" && !isSearching && !muscle && !equipment && !difficulty
        ? recent
        : tab === "frequent" && !isSearching && !muscle && !equipment && !difficulty
          ? frequent
          : tab === "custom" && !isSearching
            ? catalogResults.filter((ex) => (ex.slug ?? "").startsWith("custom-"))
            : catalogResults;
  const list = source.filter((ex) => matchesFilters(ex, tab === "all" ? "" : search, muscle, equipment));
  const loading = catalogEnabled ? catalogLoading : false;

  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.scrollTop = scrollTopRef.current;
  }, [open, list.length]);

  if (!open) return null;

  const tabs: { id: Tab; label: string; icon: typeof Star }[] = [
    { id: "all", label: "Alle", icon: Dumbbell },
    { id: "favorites", label: "Favoriten", icon: Star },
    { id: "recent", label: "Zuletzt", icon: Clock },
    { id: "frequent", label: "Häufig", icon: Dumbbell },
    { id: "custom", label: "Eigene", icon: Star },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f4f7fa] backdrop-blur-md dark:bg-zinc-950/98">
      <div className="flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-zinc-200 bg-white dark:border-white/10 dark:bg-transparent">
        <h2 className="text-lg font-bold text-zinc-900 flex-1 dark:text-white">
          Übung hinzufügen
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300"
          aria-label="Schließen"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 space-y-3 flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Übung suchen…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-12 pl-10 text-base rounded-2xl bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0",
                tab === t.id
                  ? "bg-accent text-white"
                  : "bg-white text-zinc-600 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="min-h-11 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-200"
          onClick={() => setShowBodyMap((v) => !v)}
        >
          {showBodyMap ? "Körperkarte ausblenden" : "Muskel auf Körperkarte wählen"}
        </button>
        {showBodyMap ? (
          <MuscleMap
            mode="exercise"
            onMuscleSelect={(label) => {
              const group = FILTER_MUSCLE_TO_GROUP[label] ?? "";
              if (label.includes("Brust")) setMuscle("CHEST");
              else if (label.includes("Rücken") || label.includes("Latissimus") || label.includes("Trapez")) setMuscle("BACK");
              else if (label.includes("Schulter")) setMuscle("SHOULDERS");
              else if (label.includes("Bizeps")) setMuscle("BICEPS");
              else if (label.includes("Trizeps")) setMuscle("TRICEPS");
              else if (label.includes("Unterarm")) setMuscle("FOREARMS");
              else if (label.includes("Bauch")) setMuscle("ABS");
              else if (label.includes("Wade")) setMuscle("CALVES");
              else if (group) setMuscle(group);
              else setMuscle("LEGS");
            }}
          />
        ) : null}

        <div className="flex gap-2 overflow-x-auto pb-1 shrink-0">
          {MUSCLES.map((item) => (
            <button
              key={item.value || "all-muscles"}
              type="button"
              onClick={() => setMuscle(item.value)}
              className={cn(
                "rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0",
                muscle === item.value
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-white text-zinc-600 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 shrink-0">
          {DIFFICULTY.map((item) => (
            <button
              key={item.value || "all-difficulty"}
              type="button"
              onClick={() => setDifficulty(item.value)}
              className={cn(
                "rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0",
                difficulty === item.value
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-white text-zinc-600 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 shrink-0">
          {EQUIPMENT.map((item) => (
            <button
              key={item.value || "all-equipment"}
              type="button"
              onClick={() => setEquipment(item.value)}
              className={cn(
                "rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0",
                equipment === item.value
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-white text-zinc-600 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          ref={listRef}
          className="flex-1 overflow-y-auto space-y-2 min-h-0 pb-2"
          onScroll={(event) => {
            scrollTopRef.current = event.currentTarget.scrollTop;
            const el = event.currentTarget;
            if (catalogEnabled && hasMore && !loadingMore && el.scrollTop + el.clientHeight >= el.scrollHeight - 80) {
              loadMore();
            }
          }}
        >
          {(loading || (tab === "all" && !isSearching && list.length === 0)) && list.length === 0 && (
            <p className="text-sm text-zinc-500 text-center py-8">Lädt…</p>
          )}
          {!loading && list.length === 0 && (tab !== "all" || isSearching) && (
            <p className="text-sm text-zinc-500 text-center py-8">
              {isSearching ? "Keine Treffer — anderen Begriff versuchen" : "Noch keine Einträge"}
            </p>
          )}
          {list.map((ex) => (
            <ExerciseRow
              key={ex.id}
              ex={ex}
              disabled={exclude.has(ex.id)}
              selected={selectedIds.has(ex.id)}
              onToggle={handleToggle}
            />
          ))}
          {catalogEnabled && hasMore && (
            <button
              type="button"
              className="w-full min-h-11 rounded-xl border border-zinc-200 text-sm dark:border-zinc-700"
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? "Lädt weitere Übungen…" : "Weitere Übungen laden"}
            </button>
          )}
        </div>
      </div>

      {multiple && (
        <div className="shrink-0 border-t border-zinc-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/10 dark:bg-zinc-950">
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={confirmSelection}
            className="h-12 w-full rounded-2xl bg-accent text-sm font-semibold text-white disabled:opacity-40"
          >
            {selected.length === 0
              ? "Übungen auswählen"
              : `+ ${selected.length} ${selected.length === 1 ? "Übung" : "Übungen"} hinzufügen`}
          </button>
        </div>
      )}
    </div>
  );
}
