"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Search, Star, Clock, Check, Dumbbell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useExerciseLibrarySearch, type LibraryExercise } from "@/hooks/use-exercise-library-search";
import { cn } from "@/lib/utils";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { ExerciseVisual } from "@/components/workout/exercise-visual";
import {
  getExercisePickerListsCache,
  setExercisePickerListsCache,
} from "@/lib/exercise-picker-cache";

type Tab = "all" | "favorites" | "recent" | "frequent" | "custom";

const LISTS_TTL_MS = 120_000;

const MUSCLE_LABELS: Record<string, string> = {
  CHEST: "Brust",
  BACK: "Rücken",
  SHOULDERS: "Schultern",
  NECK: "Nacken",
  BICEPS: "Bizeps",
  TRICEPS: "Trizeps",
  FOREARMS: "Unterarme",
  ABS: "Bauch",
  LEGS: "Beine",
  CALVES: "Waden",
  CARDIO: "Ganzkörper",
};

const EQUIPMENT_LABELS: Record<string, string> = {
  BARBELL: "Langhantel",
  DUMBBELL: "Kurzhantel",
  CABLE: "Kabel",
  MACHINE: "Maschine",
  BODYWEIGHT: "Körpergewicht",
  KETTLEBELL: "Kettlebell",
  BAND: "Band",
  OTHER: "Sonstiges",
};

type Props = {
  open: boolean;
  onClose: () => void;
  onPick: (exercise: LibraryExercise) => void;
  onPickBatch?: (exercises: LibraryExercise[]) => void;
  excludeIds?: string[];
  multiple?: boolean;
};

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
        "flex w-full items-center rounded-xl px-2 py-1.5 text-left [content-visibility:auto] [contain-intrinsic-size:48px]",
        disabled
          ? "bg-zinc-100 opacity-40 dark:bg-zinc-900/40"
          : selected
            ? "border border-accent/40 bg-accent/10"
            : "border border-zinc-200 bg-white hover:border-accent/40 dark:border-white/5 dark:bg-zinc-900/80"
      )}
    >
      <ExerciseVisual
        name={ex.name}
        slug={ex.slug}
        muscleGroup={ex.muscleGroup}
        imageUrl={ex.imageUrl}
        equipment={ex.equipment}
        variant="thumb"
        compact
        className="mr-2"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">{ex.name}</p>
        <p className="truncate text-[11px] text-zinc-500">
          {MUSCLE_LABELS[ex.muscleGroup] ?? ex.muscleGroup}
          {ex.equipment ? ` · ${EQUIPMENT_LABELS[ex.equipment] ?? ex.equipment}` : ""}
        </p>
      </div>
      {disabled ? (
        <span className="ml-2 shrink-0 text-[10px] text-zinc-500">Im Plan</span>
      ) : (
        <span
          className={cn(
            "ml-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
            selected
              ? "border-accent bg-accent text-white"
              : "border-zinc-300 text-transparent dark:border-zinc-600"
          )}
          aria-hidden
        >
          <Check className="h-3.5 w-3.5" />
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

  const exclude = useMemo(() => new Set(excludeIds), [excludeIds]);
  const selectedIds = useMemo(() => new Set(selected.map((ex) => ex.id)), [selected]);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    document.body.dataset.exercisePicker = "open";
    return () => {
      delete document.body.dataset.exercisePicker;
    };
  }, [open]);

  const catalogEnabled = open;
  const {
    exercises: catalogResults,
    loading: catalogLoading,
    loadMore,
    hasMore,
    loadingMore,
  } = useExerciseLibrarySearch(search, {}, { limit: 400, enabled: catalogEnabled, debounceMs: 150, compact: true });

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
    tab === "favorites" && !isSearching
      ? favorites
      : tab === "recent" && !isSearching
        ? recent
        : tab === "frequent" && !isSearching
          ? frequent
          : tab === "custom" && !isSearching
            ? catalogResults.filter((ex) => (ex.slug ?? "").startsWith("custom-"))
            : catalogResults;
  const list = isSearching
    ? source.filter((ex) => ex.name.toLowerCase().includes(search.trim().toLowerCase()))
    : source;
  const loading = catalogEnabled ? catalogLoading : false;

  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.scrollTop = scrollTopRef.current;
  }, [open, list.length]);

  if (!open || typeof document === "undefined") return null;

  const tabs: { id: Tab; label: string; icon: typeof Star }[] = [
    { id: "all", label: "Alle", icon: Dumbbell },
    { id: "favorites", label: "Favoriten", icon: Star },
    { id: "recent", label: "Zuletzt", icon: Clock },
    { id: "frequent", label: "Häufig", icon: Dumbbell },
    { id: "custom", label: "Eigene", icon: Star },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[80] flex flex-col bg-[#f4f7fa] dark:bg-zinc-950">
      <div className="flex items-center gap-2 border-b border-zinc-200 bg-white px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 dark:border-white/10 dark:bg-transparent">
        <h2 className="flex-1 text-base font-bold text-zinc-900 dark:text-white">Übung hinzufügen</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300"
          aria-label="Schließen"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-2">
        <div className="relative shrink-0">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            placeholder="Übung suchen…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-xl border-zinc-200 bg-white pl-9 text-sm dark:border-zinc-800 dark:bg-zinc-900"
          />
        </div>

        {multiple && (
          <div className="mt-2 shrink-0">
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={confirmSelection}
              className="h-11 w-full rounded-2xl bg-accent text-sm font-semibold text-white disabled:opacity-40"
            >
              {selected.length === 0
                ? "Übungen auswählen"
                : `+ ${selected.length} ${selected.length === 1 ? "Übung" : "Übungen"} hinzufügen`}
            </button>
          </div>
        )}

        <div className="mt-2 flex shrink-0 gap-1.5 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap",
                tab === t.id
                  ? "bg-accent text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
              )}
            >
              <t.icon className="h-3 w-3" />
              {t.label}
            </button>
          ))}
        </div>

        <div
          ref={listRef}
          className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pb-2"
          onScroll={(event) => {
            scrollTopRef.current = event.currentTarget.scrollTop;
            const el = event.currentTarget;
            if (catalogEnabled && hasMore && !loadingMore && el.scrollTop + el.clientHeight >= el.scrollHeight - 80) {
              loadMore();
            }
          }}
        >
          {(loading || (tab === "all" && !isSearching && list.length === 0)) && list.length === 0 && (
            <p className="py-6 text-center text-sm text-zinc-500">Lädt…</p>
          )}
          {!loading && list.length === 0 && (tab !== "all" || isSearching) && (
            <p className="py-6 text-center text-sm text-zinc-500">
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
              className="min-h-10 w-full rounded-xl border border-zinc-200 text-sm dark:border-zinc-700"
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? "Lädt weitere Übungen…" : "Weitere Übungen laden"}
            </button>
          )}
        </div>
      </div>

    </div>,
    document.body
  );
}
