"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCachedFetch } from "@/hooks/use-cached-fetch";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WorkoutBackLink } from "@/components/workout/workout-back-link";
import { Button } from "@/components/ui/button";
import {
  DayStatusIndicator,
  dayStatusRowClass,
} from "@/components/workout/day-status-indicator";
import type { DayStatus } from "@/lib/plan-day-status";
import { CACHE_KEYS, warmTrainingCaches } from "@/lib/cache-manager";
import { getCached, invalidateCache } from "@/lib/client-cache";
import { hasScreenLoaded, markScreenLoaded } from "@/lib/storage-service";
import { startWorkoutAndNavigate } from "@/lib/workout-start";
import {
  PlanDayPickerSheet,
  type PlanDayOption,
} from "@/components/workout/plan-day-picker-sheet";
import { Pencil, Play, Plus } from "lucide-react";
import { PlanOverflowMenu } from "@/components/workout/plan-overflow-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  wCard,
  wMuted,
  wSkeleton,
  wTitle,
} from "@/lib/workout-ui";

type DayStatusRow = { id: string; name: string; status: DayStatus };

type PlanDay = {
  id: string;
  name: string;
  exercises: unknown[];
};

type Plan = {
  id: string;
  name: string;
  description?: string | null;
  template?: string | null;
  days: PlanDay[];
  equipment?: string[];
  level?: string | null;
  lastSessionAt?: string | null;
  dayStatuses?: DayStatusRow[];
};

function formatLastSession(iso: string | null | undefined) {
  if (!iso) return "Noch nicht trainiert";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "Noch nicht trainiert";
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfThen = new Date(then);
  startOfThen.setHours(0, 0, 0, 0);
  const days = Math.round((startOfToday.getTime() - startOfThen.getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `vor ${days} Tagen`;
}

function PlanRow({
  plan,
  archived = false,
  onDelete,
  onArchive,
  onDuplicate,
  onActivate,
  onRestore,
}: {
  plan: Plan;
  archived?: boolean;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onDuplicate: (id: string) => void;
  onActivate: (id: string) => void;
  onRestore: (id: string) => void;
}) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const statuses = (plan.dayStatuses ?? []).filter((d) => d.status !== "rest");
  const trainingDayCount = plan.days.length;

  const trainingDays: PlanDayOption[] = useMemo(
    () =>
      plan.days
        .filter((d) => d.exercises.length > 0)
        .map((d) => ({
          id: d.id,
          name: d.name,
          exerciseCount: d.exercises.length,
        })),
    [plan.days]
  );

  const startDay = useCallback(
    async (day: PlanDayOption) => {
      setStarting(true);
      const result = await startWorkoutAndNavigate(router, {
        action: "start",
        workoutPlanId: plan.id,
        workoutDayId: day.id,
        name: `${plan.name} – ${day.name}`,
      });
      setStarting(false);
      if (result.ok) {
        setPickerOpen(false);
        return;
      }
      toast.error(result.error);
    },
    [plan.id, plan.name, router]
  );

  const onStartClick = useCallback(() => {
    if (trainingDays.length === 0) {
      toast.error("Plan hat keine Trainingstage");
      return;
    }
    if (trainingDays.length === 1) {
      void startDay(trainingDays[0]);
      return;
    }
    setPickerOpen(true);
  }, [trainingDays, startDay]);

  return (
    <>
      <li className={cn(wCard)}>
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className={cn("text-base font-semibold truncate", wTitle)}>{plan.name}</p>
              <p className={cn("text-sm mt-0.5", wMuted)}>
                {trainingDayCount} {trainingDayCount === 1 ? "Tag" : "Tage"}/Woche
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Last workout: {formatLastSession(plan.lastSessionAt)}
              </p>
            </div>
            <PlanOverflowMenu
              archived={archived}
              onStart={onStartClick}
              onActivate={() => onActivate(plan.id)}
              onEdit={() => router.push(`/workouts/plans/${plan.id}`)}
              onDuplicate={() => onDuplicate(plan.id)}
              onArchive={() => onArchive(plan.id)}
              onRestore={() => onRestore(plan.id)}
              onDelete={() => setConfirmDelete(true)}
            />
          </div>
        </div>

        {/* Day status badges */}
        {statuses.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-5 pb-3">
            {statuses.map((d) => (
              <span
                key={d.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium",
                  dayStatusRowClass(d.status)
                )}
              >
                <DayStatusIndicator status={d.status} size="sm" />
                <span className="truncate max-w-[5.5rem]">{d.name}</span>
              </span>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-0 border-t border-zinc-100 dark:border-white/[0.05]">
          <button
            type="button"
            onClick={onStartClick}
            disabled={starting}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition-colors",
              starting
                ? "text-zinc-500 cursor-not-allowed"
                : "text-accent hover:bg-accent/10 active:bg-accent/15"
            )}
          >
            {starting ? (
              <span className="text-zinc-500 text-sm">Startet…</span>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Start
              </>
            )}
          </button>
          <div className="w-px bg-zinc-100 dark:bg-white/[0.05]" />
          <Link
            href={`/workouts/plans/${plan.id}`}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
        </div>
      </li>

      <PlanDayPickerSheet
        open={pickerOpen}
        onClose={() => !starting && setPickerOpen(false)}
        planName={plan.name}
        days={trainingDays}
        onSelectDay={(day) => void startDay(day)}
        starting={starting}
      />

      {confirmDelete && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-zinc-900/40 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-zinc-900">
            <p className={cn("text-base font-semibold", wTitle)}>Plan löschen?</p>
            <p className={cn("mt-1 text-sm", wMuted)}>
              „{plan.name}“ wird entfernt. Die Trainingshistorie bleibt erhalten.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" className="h-11 rounded-xl" onClick={() => setConfirmDelete(false)}>
                Abbrechen
              </Button>
              <Button
                className="h-11 rounded-xl bg-red-600 text-white hover:bg-red-700"
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(plan.id);
                }}
              >
                Löschen
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** MyPlansScreen */
export default function MyPlansPage() {
  const hadCache = useMemo(
    () => getCached(CACHE_KEYS.PLANS_LIST) != null || hasScreenLoaded("my-plans"),
    []
  );
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());

  const [showArchived, setShowArchived] = useState(false);
  const { data, loading, reload } = useCachedFetch<{ plans: Plan[] }>(
    CACHE_KEYS.PLANS_LIST,
    "/api/workouts/plans",
    120_000,
    8000,
    { revalidateOnMount: false, staleRatio: 0.98 }
  );
  const { data: archivedData, reload: reloadArchived } = useCachedFetch<{ plans: Plan[] }>(
    "workouts-archived-plans",
    "/api/workouts/plans?archived=1",
    120_000,
    8000,
    { revalidateOnMount: false, staleRatio: 0.98 }
  );

  useEffect(() => {
    warmTrainingCaches();
  }, []);

  useEffect(() => {
    if (data?.plans) markScreenLoaded("my-plans");
  }, [data]);

  const deletePlan = useCallback(async (id: string) => {
    setRemovedIds((prev) => new Set(prev).add(id));
    invalidateCache(CACHE_KEYS.PLANS_LIST);
    invalidateCache("workouts-my-plans-hub");

    const res = await fetch(`/api/workouts/plans/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setRemovedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.error("Plan konnte nicht gelöscht werden");
    }
  }, []);

  const archivePlan = useCallback(async (id: string) => {
    setRemovedIds((prev) => new Set(prev).add(id));
    invalidateCache(CACHE_KEYS.PLANS_LIST);
    invalidateCache("workouts-my-plans-hub");
    const res = await fetch(`/api/workouts/plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archive: true }),
    });
    if (!res.ok) {
      setRemovedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.error("Plan konnte nicht archiviert werden");
      return;
    }
    invalidateCache("workouts-archived-plans");
    toast.success("Plan archiviert");
  }, []);

  const duplicatePlan = useCallback(async (id: string) => {
    const res = await fetch(`/api/workouts/plans/${id}/duplicate`, { method: "POST" });
    if (!res.ok) {
      toast.error("Plan konnte nicht dupliziert werden");
      return;
    }
    invalidateCache(CACHE_KEYS.PLANS_LIST);
    invalidateCache("workouts-my-plans-hub");
    toast.success("Plan dupliziert");
    void reload();
  }, [reload]);

  const activatePlan = useCallback(async (id: string) => {
    const res = await fetch(`/api/workouts/plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true }),
    });
    if (!res.ok) {
      toast.error("Plan konnte nicht aktiviert werden");
      return;
    }
    invalidateCache(CACHE_KEYS.PLANS_LIST);
    invalidateCache("workouts-my-plans-hub");
    toast.success("Plan aktiviert");
    void reload();
  }, [reload]);

  const restorePlan = useCallback(async (id: string) => {
    const res = await fetch(`/api/workouts/plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unarchive: true }),
    });
    if (!res.ok) {
      toast.error("Plan konnte nicht wiederhergestellt werden");
      return;
    }
    invalidateCache(CACHE_KEYS.PLANS_LIST);
    invalidateCache("workouts-archived-plans");
    invalidateCache("workouts-my-plans-hub");
    toast.success("Plan wiederhergestellt");
    void reload();
    void reloadArchived();
  }, [reload, reloadArchived]);

  const [dayFilter, setDayFilter] = useState<"all" | "short" | "long">("all");
  const [goalFilter, setGoalFilter] = useState("all");
  const [equipmentFilter, setEquipmentFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const plans = ((showArchived ? archivedData?.plans : data?.plans) ?? [])
    .filter((p) => !removedIds.has(p.id))
    .filter((p) => {
      if (dayFilter === "short") return p.days.length <= 3;
      if (dayFilter === "long") return p.days.length >= 4;
      return true;
    })
    .filter((p) => {
      if (goalFilter === "all") return true;
      const haystack = `${p.name} ${p.description ?? ""} ${p.template ?? ""}`.toLowerCase();
      return haystack.includes(goalFilter);
    })
    .filter((p) => equipmentFilter === "all" || (p.equipment ?? []).includes(equipmentFilter))
    .filter((p) => levelFilter === "all" || p.level === levelFilter);
  const showSkeleton = loading && !data && !hadCache;

  return (
    <div className="space-y-4 pb-28 max-w-lg mx-auto">
      <WorkoutBackLink />

      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className={cn("text-2xl font-bold", wTitle)}>Meine Pläne</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {plans.length} {plans.length === 1 ? "Plan" : "Pläne"}
          </p>
        </div>
        <Link href="/workouts/create">
          <Button size="sm" className="rounded-2xl h-9 px-4">
            <Plus className="h-4 w-4 mr-1.5" />
            Neuer Plan
          </Button>
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["all", "Alle"],
            ["short", "1–3 Tage"],
            ["long", "4+ Tage"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={cn(
              "h-11 shrink-0 rounded-xl px-3 text-xs font-semibold",
              dayFilter === id
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-200"
            )}
            onClick={() => setDayFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="text-left text-xs font-medium text-zinc-500"
        onClick={() => setShowArchived((value) => !value)}
      >
        {showArchived ? "Aktive Pläne anzeigen" : "Archivierte Pläne anzeigen"}
      </button>
      <div className="grid grid-cols-3 gap-2">
        <select
          className="h-11 rounded-xl border border-zinc-200 bg-white px-2 text-xs dark:border-white/10 dark:bg-zinc-900"
          value={goalFilter}
          onChange={(e) => setGoalFilter(e.target.value)}
          aria-label="Trainingsziel"
        >
          <option value="all">Ziel</option>
          <option value="muscle">Muskelaufbau</option>
          <option value="strength">Kraft</option>
          <option value="fat">Fettabbau</option>
          <option value="custom">Eigener Plan</option>
        </select>
        <select
          className="h-11 rounded-xl border border-zinc-200 bg-white px-2 text-xs dark:border-white/10 dark:bg-zinc-900"
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value)}
          aria-label="Equipment"
        >
          <option value="all">Equipment</option>
          <option value="BARBELL">Langhantel</option>
          <option value="DUMBBELL">Kurzhantel</option>
          <option value="MACHINE">Maschine</option>
          <option value="BODYWEIGHT">Körpergewicht</option>
          <option value="CABLE">Kabel</option>
        </select>
        <select
          className="h-11 rounded-xl border border-zinc-200 bg-white px-2 text-xs dark:border-white/10 dark:bg-zinc-900"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          aria-label="Trainingsniveau"
        >
          <option value="all">Niveau</option>
          <option value="BEGINNER">Anfänger</option>
          <option value="INTERMEDIATE">Mittel</option>
          <option value="ADVANCED">Advanced</option>
        </select>
      </div>

      {showSkeleton && (
        <ul className="space-y-3">
          {[1, 2, 3].map((i) => (
            <li key={i} className={cn(wSkeleton, "h-32")} />
          ))}
        </ul>
      )}

      {!showSkeleton && (
        <ul className="space-y-3">
          {plans.map((plan) => (
            <PlanRow
              key={plan.id}
              plan={plan}
              archived={showArchived}
              onDelete={deletePlan}
              onArchive={archivePlan}
              onDuplicate={duplicatePlan}
              onActivate={activatePlan}
              onRestore={restorePlan}
            />
          ))}
        </ul>
      )}

      {!loading && plans.length === 0 && (
        <div className="rounded-3xl border border-dashed border-zinc-300 dark:border-zinc-700/60 py-16 text-center space-y-4">
          <div className="mx-auto h-16 w-16 rounded-3xl bg-zinc-100 dark:bg-zinc-800/50 flex items-center justify-center">
            <Plus className="h-7 w-7 text-zinc-500" />
          </div>
          <div>
            <p className={cn("text-sm font-medium", wMuted)}>Noch kein Trainingsplan</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-600 mt-0.5">
              Erstelle einen Plan oder starte direkt
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Link href="/workouts/create">
              <Button className="rounded-2xl px-6">Plan erstellen</Button>
            </Link>
            <Link href="/workouts/quick">
              <Button variant="secondary" className="rounded-2xl px-6">Quick Workout</Button>
            </Link>
            <Link href="/workouts/discover">
              <Button variant="ghost" className="rounded-2xl px-6">Trainingsplan entdecken</Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
