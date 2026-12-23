"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Check, MoreHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  kgToUnit,
  parseReps,
  parseWeightKg,
  sanitizeRepsInput,
  sanitizeWeightInput,
  unitToKg,
  validateCompleteSet,
} from "@/lib/workout-input";

export type LiveSetKind = "WARMUP" | "WORKING" | "DROP";

export type LiveSetRowModel = {
  id: string;
  setNumber: number;
  reps: number | null;
  weightKg: number | null;
  rpe: number | null;
  notes: string | null;
  completed: boolean;
  setKind?: string | null;
  saveState?: "ok" | "pending" | "error";
};

const KIND_LABEL: Record<LiveSetKind, string> = {
  WARMUP: "Aufwärmen",
  WORKING: "Arbeit",
  DROP: "Drop",
};

function asKind(value: string | null | undefined): LiveSetKind {
  if (value === "WARMUP" || value === "DROP") return value;
  return "WORKING";
}

export const LiveSetRow = memo(function LiveSetRow({
  set,
  index,
  previous,
  unit,
  bodyweight,
  canDelete,
  onPatch,
  onComplete,
  onDelete,
  onRetry,
}: {
  set: LiveSetRowModel;
  index: number;
  previous: { weightKg: number | null; reps: number | null } | null;
  unit: "kg" | "lb";
  bodyweight: boolean;
  canDelete: boolean;
  onPatch: (setId: string, data: Partial<LiveSetRowModel>) => void;
  onComplete: (set: LiveSetRowModel) => void;
  onDelete: (setId: string) => void;
  onRetry: (set: LiveSetRowModel) => void;
}) {
  const suggestedWeight =
    set.weightKg == null && previous?.weightKg != null
      ? kgToUnit(previous.weightKg, unit)
      : set.weightKg == null
        ? null
        : kgToUnit(set.weightKg, unit);
  const suggestedReps = set.reps ?? previous?.reps ?? null;
  const [weight, setWeight] = useState(
    suggestedWeight == null ? "" : String(suggestedWeight)
  );
  const [reps, setReps] = useState(suggestedReps == null ? "" : String(suggestedReps));
  const [rpe, setRpe] = useState(set.rpe == null ? "" : String(set.rpe));
  const [notes, setNotes] = useState(set.notes ?? "");
  const [details, setDetails] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const focused = useRef(false);
  const suggested = !set.completed && set.weightKg == null && set.reps == null && previous != null;

  useEffect(() => {
    if (focused.current) return;
    const nextWeight =
      set.weightKg == null && previous?.weightKg != null
        ? kgToUnit(previous.weightKg, unit)
        : set.weightKg == null
          ? null
          : kgToUnit(set.weightKg, unit);
    setWeight(nextWeight == null ? "" : String(nextWeight));
    setReps(String(set.reps ?? previous?.reps ?? ""));
    if (set.reps == null && previous?.reps == null) setReps("");
    setRpe(set.rpe == null ? "" : String(set.rpe));
    setNotes(set.notes ?? "");
  }, [set.id, set.weightKg, set.reps, set.rpe, set.notes, previous?.weightKg, previous?.reps, unit]);

  const parsedKg = () => {
    const shown = parseWeightKg(weight);
    if (shown == null) return bodyweight && weight.trim() === "" ? 0 : null;
    return unitToKg(shown, unit);
  };

  const complete = () => {
    const kg = parsedKg();
    const weightText = kg == null ? "" : String(kg);
    const valid = validateCompleteSet(weightText, reps, { allowZeroWeight: bodyweight });
    if (!valid.ok) {
      setLocalError(valid.error);
      return;
    }
    const parsedRpeRaw = rpe.trim() === "" ? null : Number(rpe.replace(",", "."));
    const parsedRpe =
      parsedRpeRaw != null && parsedRpeRaw >= 1 && parsedRpeRaw <= 10 ? parsedRpeRaw : null;
    setLocalError(null);
    onComplete({
      ...set,
      weightKg: valid.weightKg,
      reps: valid.reps,
      rpe: parsedRpe,
      notes: notes.trim() ? notes.trim() : null,
      completed: true,
    });
  };

  const flush = () => {
    focused.current = false;
    const kg = parsedKg();
    onPatch(set.id, {
      weightKg: kg,
      reps: parseReps(reps),
      rpe: rpe.trim() === "" ? null : Number(rpe.replace(",", ".")),
      notes: notes.trim() ? notes.trim() : null,
    });
  };

  const lastLabel =
    previous?.weightKg != null || previous?.reps != null
      ? `${previous.weightKg != null ? kgToUnit(previous.weightKg, unit) : "—"}×${previous.reps ?? "—"}`
      : "—";

  return (
    <div className="space-y-1">
      <div
        className={cn(
          "grid grid-cols-[2rem_minmax(3.2rem,0.8fr)_minmax(0,1fr)_minmax(0,0.8fr)_2.75rem] items-center gap-1 rounded-lg px-1 py-0.5",
          set.completed
            ? "border border-emerald-200 bg-emerald-50 dark:border-emerald-500/25 dark:bg-emerald-500/12"
            : "border border-zinc-200 bg-zinc-50 dark:border-transparent dark:bg-zinc-800/40",
          set.saveState === "error" && "border-amber-400"
        )}
      >
        <button
          type="button"
          className="flex h-11 w-8 items-center justify-center text-xs font-bold tabular-nums text-zinc-600 dark:text-zinc-300"
          aria-label={`Satz ${index + 1}, ${KIND_LABEL[asKind(set.setKind)]}`}
          onClick={() => {
            const order: LiveSetKind[] = ["WORKING", "WARMUP", "DROP"];
            const next = order[(order.indexOf(asKind(set.setKind)) + 1) % order.length]!;
            onPatch(set.id, { setKind: next });
          }}
        >
          {asKind(set.setKind) === "WARMUP" ? "W" : asKind(set.setKind) === "DROP" ? "D" : index + 1}
        </button>
        <p
          className={cn(
            "truncate text-center text-[11px] tabular-nums",
            suggested ? "text-zinc-400" : "text-zinc-600 dark:text-zinc-300"
          )}
          title="Letztes Mal"
        >
          {lastLabel}
        </p>
        <Input
          type="text"
          inputMode="decimal"
          aria-label={`Gewicht in ${unit}`}
          placeholder={unit}
          className={cn(
            "h-11 min-w-0 text-center text-base tabular-nums",
            suggested && "text-zinc-400"
          )}
          value={weight}
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={flush}
          onChange={(e) => setWeight(sanitizeWeightInput(e.target.value))}
        />
        <Input
          type="text"
          inputMode="numeric"
          aria-label="Wiederholungen"
          placeholder="Wdh"
          className={cn(
            "h-11 min-w-0 text-center text-base tabular-nums",
            suggested && "text-zinc-400"
          )}
          value={reps}
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={flush}
          onChange={(e) => setReps(sanitizeRepsInput(e.target.value))}
        />
        <button
          type="button"
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl",
            set.completed
              ? "bg-emerald-600 text-white"
              : "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
          )}
          aria-label={set.completed ? "Satz wieder öffnen" : "Satz abschließen"}
          onClick={() => {
            if (set.completed) {
              onComplete({ ...set, completed: false });
              return;
            }
            complete();
          }}
        >
          <Check className="h-5 w-5" />
        </button>
      </div>
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          className="flex h-11 items-center gap-1 text-xs text-zinc-500"
          onClick={() => setDetails((open) => !open)}
        >
          <MoreHorizontal className="h-4 w-4" />
          {set.rpe != null ? `RPE ${set.rpe}` : "RPE, Notiz"}
        </button>
        {suggested ? (
          <span className="text-[11px] text-zinc-400">Vorschlag, noch nicht gespeichert</span>
        ) : set.saveState === "pending" ? (
          <span className="text-[11px] text-zinc-400">Speichert…</span>
        ) : null}
        {canDelete ? (
          <button
            type="button"
            className="h-11 px-2 text-xs text-zinc-500"
            onClick={() => onDelete(set.id)}
          >
            Entfernen
          </button>
        ) : null}
      </div>
      {details ? (
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 px-1">
          <Input
            type="text"
            inputMode="decimal"
            aria-label="RPE"
            placeholder="RPE"
            className="h-11 text-center"
            value={rpe}
            onChange={(e) => setRpe(e.target.value.replace(/[^\d.,]/g, "").slice(0, 4))}
            onBlur={flush}
          />
          <Input
            type="text"
            aria-label="Satznotiz"
            placeholder="Notiz"
            className="h-11"
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 200))}
            onBlur={flush}
          />
        </div>
      ) : null}
      {localError ? <p className="px-1 text-[11px] text-amber-600">{localError}</p> : null}
      {set.saveState === "error" ? (
        <button
          type="button"
          className="min-h-11 px-1 text-[11px] font-medium text-amber-600"
          onClick={() =>
            onRetry({
              ...set,
              weightKg: parsedKg() ?? set.weightKg,
              reps: parseReps(reps) ?? set.reps,
            })
          }
        >
          Nicht gespeichert · Erneut versuchen
        </button>
      ) : null}
    </div>
  );
});
