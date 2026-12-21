"use client";

import { useCallback, useEffect, useMemo, useRef, useState, memo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Pause, Play, Plus, Timer, Trash2, Trophy, Dumbbell, ChevronLeft } from "lucide-react";
import { EndWorkoutDialog } from "@/components/workout/end-workout-dialog";
import { ExercisePickerSheet } from "@/components/workout/exercise-picker-sheet";
import { clearActiveWorkoutCaches, PENDING_LIVE_SESSION_KEY } from "@/lib/workout-cache-sync";
import { hapticSuccess, hapticTap } from "@/lib/haptic";
import {
  parseReps,
  parseWeightKg,
  sanitizeRepsInput,
  sanitizeWeightInput,
  formatLastPerformance,
  formatWorkoutClock,
  isNewWeightPr,
  validateCompleteSet,
} from "@/lib/workout-input";
import {
  addRestSeconds,
  clearLiveRestStorage,
  clearRest as emptyRest,
  pauseRest,
  readLiveRest,
  remainingRestSec,
  resumeRest,
  startRest as makeRest,
  writeLiveRest,
  type LiveRestState,
} from "@/lib/live-rest-timer";
import {
  mergeLiveSession,
  nextSetNumber,
  readLiveDraft,
  writeLiveDraft,
  clearLiveDraft,
  type LiveDraftSession,
} from "@/lib/live-session-draft";
import type { LibraryExercise } from "@/hooks/use-exercise-library-search";
import type { HomeDataPayload } from "@/lib/home-defaults";
import { cn } from "@/lib/utils";

const WORKOUT_SEQ_KEY = "workout-save-seq";

function nextDefaultWorkoutName() {
  if (typeof window === "undefined") return "Workout 001";
  const n = Number(localStorage.getItem(WORKOUT_SEQ_KEY) ?? "0") + 1;
  return `Workout ${String(n).padStart(3, "0")}`;
}

function bumpWorkoutSeq() {
  if (typeof window === "undefined") return;
  const n = Number(localStorage.getItem(WORKOUT_SEQ_KEY) ?? "0") + 1;
  localStorage.setItem(WORKOUT_SEQ_KEY, String(n));
}

type SaveState = "ok" | "pending" | "error";

type SetRow = {
  id: string;
  exerciseLibraryId: string | null;
  exerciseName: string;
  setNumber: number;
  reps: number | null;
  weightKg: number | null;
  rpe: number | null;
  restSeconds: number | null;
  completed: boolean;
  notes: string | null;
  workoutSessionId?: string;
  saveState?: SaveState;
  exercise?: { muscleGroup?: string | null } | null;
};

const LiveSetRow = memo(function LiveSetRow({
  set,
  index,
  canDelete,
  onPatch,
  onComplete,
  onDelete,
  onRetry,
}: {
  set: SetRow;
  index: number;
  canDelete: boolean;
  onPatch: (setId: string, data: Partial<SetRow>) => void;
  onComplete: (set: SetRow) => void;
  onDelete: (setId: string) => void;
  onRetry: (set: SetRow) => void;
}) {
  const [weight, setWeight] = useState(
    set.weightKg == null ? "" : String(set.weightKg)
  );
  const [reps, setReps] = useState(set.reps == null ? "" : String(set.reps));
  const [rpe, setRpe] = useState(set.rpe == null ? "" : String(set.rpe));
  const [notes, setNotes] = useState(set.notes ?? "");
  const [localError, setLocalError] = useState<string | null>(null);
  const focused = useRef(false);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focused.current) return;
    setWeight(set.weightKg == null ? "" : String(set.weightKg));
    setReps(set.reps == null ? "" : String(set.reps));
    setRpe(set.rpe == null ? "" : String(set.rpe));
    setNotes(set.notes ?? "");
  }, [set.id, set.weightKg, set.reps, set.rpe, set.notes]);

  const keepRowVisible = () => {
    focused.current = true;
    rowRef.current?.scrollIntoView({ block: "center", inline: "nearest" });
  };

  const flushRow = () => {
    focused.current = false;
    const parsedReps = parseReps(reps);
    const parsedWeight = parseWeightKg(weight);
    const parsedRpeRaw = rpe.trim() === "" ? null : Number(rpe.replace(",", "."));
    const parsedRpe =
      parsedRpeRaw != null && Number.isFinite(parsedRpeRaw) && parsedRpeRaw >= 1 && parsedRpeRaw <= 10
        ? parsedRpeRaw
        : null;
    const parsedNotes = notes.trim() ? notes.trim() : null;
    const valid = validateCompleteSet(weight, reps);

    if (set.completed) {
      if (!valid.ok) {
        setLocalError(null);
        onComplete({ ...set, reps: parsedReps, weightKg: parsedWeight });
        return;
      }
      if (
        parsedReps !== set.reps ||
        parsedWeight !== set.weightKg ||
        parsedRpe !== set.rpe ||
        parsedNotes !== set.notes
      ) {
        onPatch(set.id, {
          reps: parsedReps,
          weightKg: parsedWeight,
          rpe: parsedRpe,
          notes: parsedNotes,
        });
      }
      return;
    }

    if (valid.ok) {
      setLocalError(null);
      onComplete({
        ...set,
        weightKg: valid.weightKg,
        reps: valid.reps,
        rpe: parsedRpe,
        notes: parsedNotes,
      });
      return;
    }

    onPatch(set.id, {
      reps: parsedReps,
      weightKg: parsedWeight,
      rpe: parsedRpe,
      notes: parsedNotes,
    });
    if (reps.trim() !== "" || weight.trim() !== "") {
      setLocalError(valid.error);
    } else {
      setLocalError(null);
    }
  };

  const handleRowBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && rowRef.current?.contains(next)) return;
    flushRow();
  };

  return (
    <div ref={rowRef} className="space-y-0.5 set-row-enter" onBlurCapture={handleRowBlur}>
      <div
        className={cn(
          "grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1.2fr)] gap-1.5 items-center rounded-lg px-1 py-0.5 min-h-10",
          set.completed
            ? "bg-emerald-50 border border-emerald-200 set-complete-flash dark:bg-emerald-500/12 dark:border-emerald-500/25"
            : "bg-zinc-50 border border-zinc-200 dark:bg-zinc-800/40 dark:border-transparent",
          set.saveState === "error" && "border-amber-400 dark:border-amber-500/40"
        )}
      >
        <button
          type="button"
          className={cn(
            "flex min-h-10 min-w-7 items-center justify-center text-xs font-bold tabular-nums rounded-md",
            set.completed
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-zinc-500 dark:text-zinc-400"
          )}
          onClick={() => {
            if (!set.completed) return;
            onComplete({ ...set });
          }}
          aria-label={set.completed ? "Satz wieder öffnen" : `Satz ${index + 1}`}
        >
          {index + 1}
        </button>
        <div className="flex items-center min-w-0">
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Wdh"
            aria-label="Wiederholungen"
            className="h-10 min-w-0 flex-1 text-base text-center rounded-lg tabular-nums keyboard-stable-input appearance-none border-zinc-200 bg-white text-zinc-900 focus-visible:ring-accent/50 dark:border-white/10 dark:bg-black/40 dark:text-white"
            value={reps}
            onFocus={keepRowVisible}
            onChange={(e) => {
              const next = sanitizeRepsInput(e.target.value);
              if (next === "" || Number(next) <= 100) setReps(next);
              setLocalError(null);
            }}
          />
        </div>
        <div className="flex items-center gap-1 min-w-0">
          <Input
            type="text"
            inputMode="decimal"
            pattern="[0-9]*[.,]?[0-9]*"
            placeholder="kg"
            aria-label="Gewicht in Kilogramm"
            className="h-10 min-w-0 flex-1 text-base text-center rounded-lg tabular-nums keyboard-stable-input appearance-none border-zinc-200 bg-white text-zinc-900 focus-visible:ring-accent/50 dark:border-white/10 dark:bg-black/40 dark:text-white"
            value={weight}
            onFocus={keepRowVisible}
            onChange={(e) => {
              setWeight(sanitizeWeightInput(e.target.value));
              setLocalError(null);
            }}
          />
          <span className="text-[9px] font-bold text-zinc-400 shrink-0 w-5 tracking-wide">
            KG
          </span>
        </div>
      </div>
      {(localError || set.saveState === "error" || canDelete) && (
        <div className="flex items-center justify-between px-1">
          {localError ? (
            <span className="text-[11px] font-medium text-amber-300 px-1">{localError}</span>
          ) : set.saveState === "error" ? (
            <button
              type="button"
              className="text-[11px] font-medium text-amber-300 min-h-11 px-1"
              onClick={() =>
                onRetry({
                  ...set,
                  weightKg: parseWeightKg(weight) ?? set.weightKg,
                  reps: parseReps(reps) ?? set.reps,
                })
              }
            >
              Sync fehlgeschlagen · Erneut versuchen
            </button>
          ) : (
            <span />
          )}
          {canDelete && (
            <Button
              size="icon"
              variant="ghost"
              className="h-11 w-11 rounded-xl"
              onClick={() => onDelete(set.id)}
              aria-label="Satz entfernen"
            >
              <Trash2 className="h-4 w-4 text-zinc-500" />
            </Button>
          )}
        </div>
      )}
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 px-1 pt-1">
        <Input
          type="text"
          inputMode="decimal"
          placeholder="RPE"
          aria-label="RPE"
          className="h-10 text-center rounded-lg"
          value={rpe}
          onFocus={keepRowVisible}
          onChange={(e) => setRpe(e.target.value.replace(/[^\d.,]/g, "").slice(0, 4))}
        />
        <Input
          type="text"
          placeholder="Notiz"
          aria-label="Satznotiz"
          className="h-10 rounded-lg"
          value={notes}
          onFocus={keepRowVisible}
          onChange={(e) => setNotes(e.target.value.slice(0, 200))}
        />
      </div>
    </div>
  );
});

const LiveElapsedClock = memo(function LiveElapsedClock({
  startedAt,
}: {
  startedAt: string;
}) {
  const [elapsed, setElapsed] = useState(() =>
    Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000))
  );

  useEffect(() => {
    const start = new Date(startedAt).getTime();
    const tick = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    tick();
    const t = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, [startedAt]);

  return (
    <p className="text-base font-semibold text-white font-mono tabular-nums tracking-tight">
      {formatWorkoutClock(elapsed)}
    </p>
  );
});

const LiveRestTimer = memo(function LiveRestTimer({
  rest,
  onChange,
}: {
  rest: LiveRestState;
  onChange: (next: LiveRestState) => void;
}) {
  const [left, setLeft] = useState(() => remainingRestSec(rest, Date.now()));
  const paused = rest.pausedAt != null && (rest.remainingMs ?? 0) > 0;
  const endedRef = useRef(false);

  useEffect(() => {
    endedRef.current = false;
    const tick = () => {
      const remaining = remainingRestSec(rest, Date.now());
      setLeft(remaining);
      if (
        remaining <= 0 &&
        rest.endAt != null &&
        rest.pausedAt == null &&
        !endedRef.current
      ) {
        endedRef.current = true;
        onChange(emptyRest());
      }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [rest, onChange]);

  if (left <= 0 && !paused) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-50 px-3"
      style={{ bottom: "calc(5.25rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="pointer-events-auto mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-xl backdrop-blur-md dark:border-white/[0.1] dark:bg-zinc-900/95">
        <div className="flex items-center gap-3">
          <Timer className="h-4 w-4 text-zinc-500 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              {paused ? "Pausiert" : "Rest"}
            </p>
            <p className="text-2xl font-semibold text-zinc-900 tabular-nums leading-none mt-0.5 dark:text-white">
              {formatWorkoutClock(left)}
            </p>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <Button
            type="button"
            variant="secondary"
            className="h-11 rounded-xl text-xs"
            aria-label={paused ? "Pause fortsetzen" : "Pause anhalten"}
            onClick={() =>
              onChange(paused ? resumeRest(rest, Date.now()) : pauseRest(rest, Date.now()))
            }
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5 mr-1" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 mr-1" />
                Pause
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-11 rounded-xl text-xs"
            aria-label="30 Sekunden hinzufügen"
            onClick={() => onChange(addRestSeconds(rest, 30, Date.now()))}
          >
            +30
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-11 rounded-xl text-xs"
            aria-label="Pause überspringen"
            onClick={() => onChange(emptyRest())}
          >
            Skip
          </Button>
        </div>
      </div>
    </div>
  );
});

type SessionData = {
  id: string;
  name: string;
  startedAt: string;
  status?: string;
  sets: SetRow[];
  workoutDayId?: string | null;
  workoutPlanId?: string | null;
};

export function LiveWorkout({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [previousByExercise, setPreviousByExercise] = useState<Record<string, SetRow[]>>({});
  const [rest, setRest] = useState<LiveRestState>(() => emptyRest());
  const [dialog, setDialog] = useState<"finish" | "leave" | null>(null);
  const [savingFinish, setSavingFinish] = useState(false);
  const [defaultEndName, setDefaultEndName] = useState("Workout 001");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [replaceFrom, setReplaceFrom] = useState<{
    exerciseLibraryId: string | null;
    exerciseName: string;
  } | null>(null);
  const patchTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const inflight = useRef(new Set<string>());
  const addingLock = useRef(false);
  const sessionRef = useRef<SessionData | null>(null);
  sessionRef.current = session;

  const applyRest = useCallback(
    (next: LiveRestState) => {
      setRest(next);
      writeLiveRest(sessionId, next);
    },
    [sessionId]
  );

  const load = useCallback(async () => {
    const res = await fetch(`/api/workouts/sessions/${sessionId}`);
    const data = await res.json();
    if (!res.ok) return;
    const remote = data.session as SessionData & { status?: string };
    if (remote.status === "COMPLETED") {
      clearLiveDraft(sessionId);
      router.replace(`/workouts/summary/${sessionId}`);
      return;
    }
    if (remote.status === "CANCELLED") {
      clearLiveDraft(sessionId);
      router.replace("/workouts");
      return;
    }
    setSession((prev) => mergeLiveSession(prev as LiveDraftSession | null, remote));
    setPreviousByExercise(data.previousByExercise ?? {});
  }, [sessionId, router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = readLiveRest(sessionId);
    if (stored && remainingRestSec(stored, Date.now()) > 0) {
      setRest(stored);
    }
    const draft = readLiveDraft(sessionId);
    const raw = sessionStorage.getItem(PENDING_LIVE_SESSION_KEY);
    if (raw) {
      try {
        const pending = JSON.parse(raw) as SessionData;
        if (pending.id === sessionId) {
          setSession(mergeLiveSession(draft, pending));
          sessionStorage.removeItem(PENDING_LIVE_SESSION_KEY);
        }
      } catch {
        /* ignore */
      }
    } else if (draft?.id === sessionId) {
      setSession(draft);
    }
    load();
  }, [sessionId, load]);

  useEffect(() => {
    if (!session) return;
    const t = setTimeout(() => writeLiveDraft(session), 250);
    return () => clearTimeout(t);
  }, [session]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      const stored = readLiveRest(sessionId);
      if (stored) setRest(stored);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, [sessionId]);

  useEffect(() => {
    const timers = patchTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        sentinel = await navigator.wakeLock.request("screen");
      } catch {
        /* unsupported / denied */
      }
    };
    void request();
    const onVis = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void sentinel?.release();
    };
  }, []);

  const grouped = useMemo(() => {
    if (!session) return [];
    const map = new Map<string, SetRow[]>();
    for (const s of session.sets) {
      const k = s.exerciseLibraryId ?? s.exerciseName;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(s);
    }
    return Array.from(map.entries()).map(([key, sets]) => ({
      key,
      name: sets[0]?.exerciseName ?? key,
      exerciseLibraryId: sets[0]?.exerciseLibraryId ?? null,
      muscleGroup: sets[0]?.exercise?.muscleGroup ?? null,
      sets: sets.sort((a, b) => a.setNumber - b.setNumber),
    }));
  }, [session]);

  const completedSets = session?.sets.filter((s) => s.completed).length ?? 0;
  const totalSets = session?.sets.length ?? 0;
  const completedExercises = grouped.filter((g) => g.sets.some((s) => s.completed)).length;
  const totalVolume = useMemo(
    () =>
      session?.sets.reduce(
        (acc, s) => (s.completed ? acc + (s.weightKg ?? 0) * (s.reps ?? 0) : acc),
        0
      ) ?? 0,
    [session]
  );
  const elapsedSec = session
    ? Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
    : 0;

  const markSave = useCallback((setId: string, saveState: SaveState) => {
    setSession((s) => {
      if (!s) return s;
      return {
        ...s,
        sets: s.sets.map((row) => (row.id === setId ? { ...row, saveState } : row)),
      };
    });
  }, []);

  const patchSet = useCallback(
    async (setId: string, data: Partial<SetRow>, immediate = false) => {
      setSession((s) => {
        if (!s) return s;
        return {
          ...s,
          sets: s.sets.map((row) =>
            row.id === setId ? { ...row, ...data, saveState: "pending" } : row
          ),
        };
      });

      const send = async () => {
        if (inflight.current.has(setId)) return;
        inflight.current.add(setId);
        try {
          const res = await fetch(`/api/workouts/sessions/${sessionId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "updateSet", setId, ...data }),
          });
          if (!res.ok) {
            markSave(setId, "error");
            toast.error("Satz nicht gespeichert");
            return;
          }
          markSave(setId, "ok");
        } catch {
          markSave(setId, "error");
          toast.error("Satz nicht gespeichert");
        } finally {
          inflight.current.delete(setId);
        }
      };

      if (immediate) {
        await send();
        return;
      }

      const existing = patchTimers.current.get(setId);
      if (existing) clearTimeout(existing);
      patchTimers.current.set(
        setId,
        setTimeout(() => {
          patchTimers.current.delete(setId);
          void send();
        }, 400)
      );
    },
    [sessionId, markSave]
  );

  const deleteSet = useCallback(
    async (setId: string) => {
      const prev = sessionRef.current;
      setSession((s) => {
        if (!s) return s;
        return { ...s, sets: s.sets.filter((row) => row.id !== setId) };
      });
      try {
        const res = await fetch(`/api/workouts/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "deleteSet", setId }),
        });
        if (!res.ok) {
          setSession(prev);
          toast.error("Satz konnte nicht gelöscht werden");
        }
      } catch {
        setSession(prev);
        toast.error("Satz konnte nicht gelöscht werden");
      }
    },
    [sessionId]
  );

  const completeSet = useCallback(
    (row: SetRow) => {
      if (inflight.current.has(row.id)) return;
      const nextCompleted = !row.completed;
      void patchSet(
        row.id,
        {
          completed: nextCompleted,
          weightKg: row.weightKg,
          reps: row.reps,
          rpe: row.rpe,
          notes: row.notes,
        },
        true
      );
      if (nextCompleted) {
        hapticTap();
        applyRest(makeRest(row.restSeconds ?? 90, Date.now()));
      }
    },
    [patchSet, applyRest]
  );

  async function addSet(exerciseName: string, exerciseLibraryId: string | null, setNumber?: number) {
    if (addingLock.current) return;
    addingLock.current = true;

    const siblings =
      session?.sets.filter(
        (s) =>
          (exerciseLibraryId && s.exerciseLibraryId === exerciseLibraryId) ||
          s.exerciseName === exerciseName
      ) ?? [];
    const nextNumber = setNumber ?? nextSetNumber(siblings);
    const lastSet = siblings.sort((a, b) => b.setNumber - a.setNumber)[0];

    const tempId = `temp-set-${Date.now()}`;
    const optimistic: SetRow = {
      id: tempId,
      exerciseLibraryId,
      exerciseName,
      setNumber: nextNumber,
      reps: lastSet?.reps ?? null,
      weightKg: lastSet?.weightKg ?? null,
      rpe: null,
      restSeconds: lastSet?.restSeconds ?? 90,
      completed: false,
      notes: null,
      saveState: "pending",
    };

    setSession((s) => (s ? { ...s, sets: [...s.sets, optimistic] } : s));

    try {
      const res = await fetch(`/api/workouts/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "addSet",
          exerciseName,
          exerciseLibraryId: exerciseLibraryId ?? undefined,
          setNumber: nextNumber,
          reps: optimistic.reps ?? undefined,
          weightKg: optimistic.weightKg ?? undefined,
          restSeconds: optimistic.restSeconds ?? 90,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSession((s) =>
          s
            ? {
                ...s,
                sets: s.sets.map((row) =>
                  row.id === tempId ? { ...row, saveState: "error" as const } : row
                ),
              }
            : s
        );
        toast.error("Satz konnte nicht hinzugefügt werden");
        return;
      }
      const created = data.set as SetRow;
      setSession((s) =>
        s
          ? { ...s, sets: s.sets.map((row) => (row.id === tempId ? { ...created, saveState: "ok" } : row)) }
          : s
      );
    } catch {
      setSession((s) =>
        s
          ? {
              ...s,
              sets: s.sets.map((row) =>
                row.id === tempId ? { ...row, saveState: "error" as const } : row
              ),
            }
          : s
      );
      toast.error("Satz konnte nicht hinzugefügt werden");
    } finally {
      addingLock.current = false;
    }
  }

  async function addExerciseFromPicker(ex: LibraryExercise) {
    if (replaceFrom) {
      const targets = session?.sets.filter(
        (row) =>
          row.exerciseLibraryId === replaceFrom.exerciseLibraryId &&
          row.exerciseName === replaceFrom.exerciseName
      ) ?? [];
      setPickerOpen(false);
      setReplaceFrom(null);
      for (const row of targets) {
        await patchSet(row.id, {
          exerciseLibraryId: ex.id,
          exerciseName: ex.name,
        });
      }
      return;
    }
    const existing = session?.sets.filter(
      (s) => s.exerciseLibraryId === ex.id || s.exerciseName === ex.name
    );
    if (existing && existing.length > 0) {
      toast.message("Übung bereits im Workout");
      return;
    }
    setPickerOpen(false);
    void addSet(ex.name, ex.id);
  }

  async function saveCompletedWorkout(name: string) {
    if (savingFinish) return;
    setSavingFinish(true);
    hapticSuccess();
    router.prefetch(`/workouts/summary/${sessionId}`);

    try {
      const res = await fetch(`/api/workouts/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete", name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSavingFinish(false);
        toast.error("Fehler beim Speichern — bitte erneut versuchen");
        return;
      }
      clearLiveRestStorage(sessionId);
      clearLiveDraft(sessionId);
      clearActiveWorkoutCaches({
        name,
        completedAt: new Date().toISOString(),
        workoutDayId: sessionRef.current?.workoutDayId ?? null,
        nextWorkout:
          (data.nextWorkout as HomeDataPayload["nextWorkout"]) ?? null,
      });
      if (!data.alreadyCompleted) bumpWorkoutSeq();
      if (data.newPRs?.length) {
        toast.success(`${data.newPRs.length} neue Personal Records!`, {
          icon: <Trophy className="h-4 w-4" />,
        });
      }
      router.push(`/workouts/summary/${sessionId}`);
    } catch {
      setSavingFinish(false);
      toast.error("Netzwerkfehler beim Speichern");
    }
  }

  function saveAndExit() {
    setDialog(null);
    router.push("/workouts");
  }

  async function discardWorkout() {
    setDialog(null);
    try {
      const res = await fetch(`/api/workouts/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      if (!res.ok) {
        toast.error("Workout konnte nicht verworfen werden");
        return;
      }
      clearLiveRestStorage(sessionId);
      clearLiveDraft(sessionId);
      clearActiveWorkoutCaches();
      router.push("/workouts");
    } catch {
      toast.error("Workout konnte nicht verworfen werden");
    }
  }

  if (!session) {
    return (
      <div className="space-y-4 max-w-lg mx-auto">
        <div className="h-28 rounded-2xl bg-zinc-100 border border-zinc-200 dark:bg-zinc-900/80 dark:border-white/[0.06]" />
        <div className="h-40 rounded-2xl bg-zinc-100 border border-zinc-200 dark:bg-zinc-900/80 dark:border-white/[0.06]" />
      </div>
    );
  }

  return (
    <>
      <EndWorkoutDialog
        open={dialog != null}
        variant={dialog === "leave" ? "leave" : "finish"}
        defaultName={defaultEndName}
        completedSets={completedSets}
        totalSets={totalSets}
        volumeKg={Math.round(totalVolume)}
        durationSec={elapsedSec}
        exerciseCount={grouped.length}
        saving={savingFinish}
        onFinish={(name) => void saveCompletedWorkout(name)}
        onContinue={() => setDialog(null)}
        onSaveAndExit={saveAndExit}
        onDiscard={() => void discardWorkout()}
      />
    <div className="space-y-4 pb-[calc(10.5rem+env(safe-area-inset-bottom,0px))] max-w-lg lg:max-w-4xl mx-auto keyboard-stable-page">
      <div
        className="sticky top-0 z-30 pb-2 bg-[#f4f7fa]/95 backdrop-blur-md border-b border-zinc-200 -mx-2 px-2 sm:-mx-1 sm:px-1 dark:bg-zinc-950/95 dark:border-white/[0.06]"
        style={{
          paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))",
        }}
      >
        <div className="flex items-center gap-2 min-h-12">
          <Button
            variant="ghost"
            className="h-11 min-w-[4.75rem] rounded-xl shrink-0 px-2 gap-0.5 text-sm font-semibold text-zinc-700 dark:text-zinc-200"
            onClick={() => setDialog("leave")}
            aria-label="Zurück zum Training"
          >
            <ChevronLeft className="h-5 w-5 shrink-0" />
            Zurück
          </Button>
          <div className="min-w-0 flex-1 text-center px-1">
            <h1 className="text-sm sm:text-base font-semibold text-zinc-900 truncate leading-tight dark:text-white">
              {session.name}
            </h1>
            <LiveElapsedClock startedAt={session.startedAt} />
          </div>
          <div className="w-[4.75rem] shrink-0" aria-hidden />
        </div>
        <div className="mt-1.5 px-1">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 tabular-nums">
            <span>
              {completedExercises} / {grouped.length} Übungen
            </span>
            <span>
              {completedSets}/{totalSets} Sätze
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-zinc-200 overflow-hidden dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{
                width: `${
                  totalSets > 0
                    ? Math.min(100, Math.round((completedSets / totalSets) * 100))
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
        {remainingRestSec(rest, Date.now()) <= 0 && rest.pausedAt == null && (
          <div className="mt-2 grid grid-cols-3 gap-2 px-1">
            {[60, 90, 120].map((sec) => (
              <Button
                key={sec}
                type="button"
                variant="secondary"
                className="h-11 rounded-xl text-xs"
                aria-label={`${sec} Sekunden Pause starten`}
                onClick={() => applyRest(makeRest(sec, Date.now()))}
              >
                {sec}s
              </Button>
            ))}
          </div>
        )}
      </div>
      <LiveRestTimer rest={rest} onChange={applyRest} />

      {grouped.length === 0 && (
        <div className="rounded-2xl border border-dashed border-zinc-300 py-12 text-center px-4 dark:border-zinc-700">
          <Dumbbell className="h-10 w-10 text-zinc-400 mx-auto mb-3 dark:text-zinc-600" />
          <p className="text-zinc-600 text-sm dark:text-zinc-400">
            Noch keine Übungen — füge deine erste hinzu.
          </p>
          <Button
            className="mt-4 h-12 rounded-xl"
            onClick={() => setPickerOpen(true)}
          >
            <Plus className="h-5 w-5 mr-2" />
            Übung hinzufügen
          </Button>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-2 lg:gap-4 space-y-4 lg:space-y-0">
      {grouped.map(({ key, name, exerciseLibraryId, muscleGroup, sets }) => {
        const history = previousByExercise[key] ?? [];
        const lastLine = formatLastPerformance(history);
        const newPr = isNewWeightPr(sets, history);

        return (
          <div key={key} className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-sm dark:border-white/[0.08] dark:bg-zinc-900/60 dark:shadow-none">
            <div className="px-4 py-3.5 border-b border-zinc-100 dark:border-white/[0.06]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {exerciseLibraryId ? (
                    <Link
                      href={`/workouts/exercises/${exerciseLibraryId}`}
                      className="text-lg font-semibold text-zinc-900 uppercase tracking-wide dark:text-white"
                    >
                      {name}
                    </Link>
                  ) : (
                    <h2 className="text-lg font-semibold text-zinc-900 uppercase tracking-wide dark:text-white">
                      {name}
                    </h2>
                  )}
                  {muscleGroup && (
                    <p className="text-xs text-zinc-500 mt-0.5">{muscleGroup}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="shrink-0 text-xs text-cyan-700 dark:text-cyan-300 min-h-11 px-2"
                  onClick={() => {
                    setReplaceFrom({ exerciseLibraryId, exerciseName: name });
                    setPickerOpen(true);
                  }}
                >
                  Tauschen
                </button>
                {newPr && (
                  <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                    New PR
                  </span>
                )}
              </div>
              {lastLine ? (
                <p className="mt-1.5 text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                  Last: {lastLine}
                </p>
              ) : (
                <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-600">
                  Noch keine Daten
                </p>
              )}
            </div>
            <div className="p-3 space-y-1">
              <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.1fr)_2.75rem] gap-2 text-[10px] uppercase tracking-wide text-zinc-500 px-1.5">
                <span>Set</span>
                <span>Reps</span>
                <span>KG</span>
                <span className="text-center">✓</span>
              </div>
              {sets.map((set, index) => (
                <LiveSetRow
                  key={set.id}
                  set={set}
                  index={index}
                  canDelete={sets.length > 1}
                  onPatch={patchSet}
                  onComplete={completeSet}
                  onDelete={deleteSet}
                  onRetry={(row) =>
                    void patchSet(
                      row.id,
                      {
                        completed: row.completed,
                        weightKg: row.weightKg,
                        reps: row.reps,
                        rpe: row.rpe,
                      },
                      true
                    )
                  }
                />
              ))}
              <Button
                variant="outline"
                className="w-full h-11 mt-1 rounded-xl border-dashed border-zinc-300 dark:border-zinc-700"
                onClick={() => void addSet(name, exerciseLibraryId)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Satz hinzufügen
              </Button>
            </div>
          </div>
        );
      })}
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md safe-area-pb dark:border-white/[0.08] dark:bg-zinc-950/95">
        <div className="max-w-lg lg:max-w-4xl mx-auto px-4 pt-3 pb-3 space-y-2">
          <Button
            className="w-full h-14 min-h-14 rounded-2xl text-base font-semibold shadow-lg shadow-accent/20 lg:h-12 lg:min-h-12"
            onClick={() => {
              setDefaultEndName(session.name || nextDefaultWorkoutName());
              setDialog("finish");
            }}
          >
            Fertig
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="h-11 rounded-2xl border-zinc-200 text-zinc-700 dark:border-white/15 dark:text-zinc-300"
              onClick={() => setDialog("leave")}
            >
              Zurück
            </Button>
            <Button
              variant="outline"
              className="h-11 rounded-2xl border-dashed border-zinc-300 text-zinc-700 dark:border-white/15 dark:text-zinc-300"
              onClick={() => setPickerOpen(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Übung
            </Button>
          </div>
        </div>
      </div>

      <ExercisePickerSheet
        open={pickerOpen}
        onClose={() => {
          setPickerOpen(false);
          setReplaceFrom(null);
        }}
        onPick={addExerciseFromPicker}
        excludeIds={
          grouped
            .map((g) => g.exerciseLibraryId)
            .filter((id): id is string => Boolean(id))
        }
      />
    </div>
    </>
  );
}
