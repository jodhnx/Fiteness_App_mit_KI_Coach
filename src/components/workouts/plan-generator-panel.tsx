"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { wInput, wMuted } from "@/lib/workout-ui";
import { cn } from "@/lib/utils";
import { startWorkoutAndNavigate } from "@/lib/workout-start";
import { ExerciseVisual } from "@/components/workout/exercise-visual";

const FOCUS_OPTIONS = [
  { id: "CHEST", label: "Brust" },
  { id: "BACK", label: "Rücken" },
  { id: "SHOULDERS", label: "Schultern" },
  { id: "LEGS", label: "Beine" },
  { id: "ABS", label: "Bauch" },
] as const;

function mapGoal(goal: string | null | undefined): string {
  if (goal === "STRENGTH") return "STRENGTH_GAIN";
  if (goal === "LOSE_WEIGHT") return "FAT_LOSS";
  if (goal === "GAIN_MUSCLE") return "MUSCLE_GAIN";
  if (goal === "GENERAL_FITNESS" || goal === "ENDURANCE" || goal === "MAINTAIN") {
    return "GENERAL_FITNESS";
  }
  return "MUSCLE_GAIN";
}

type Proposal = {
  ok: boolean;
  name: string;
  rationale: string[];
  warnings: string[];
  progression: string;
  days: {
    name: string;
    estimatedMinutes: number;
    exercises: { name: string; targetSets: number; targetReps: string; restSeconds: number }[];
  }[];
  alternatives: { forSlug: string; name: string }[];
};

export function PlanGeneratorPanel() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [keepExisting, setKeepExisting] = useState(true);
  const [form, setForm] = useState({
    goal: "MUSCLE_GAIN",
    experience: "INTERMEDIATE",
    strengthDays: 3,
    durationMinutes: 60,
    equipment: "GYM",
    location: "GYM",
    upperDays: 2,
    lowerDays: 1,
    runDays: 2,
    excluded: "",
    focusMuscles: [] as string[],
  });

  useEffect(() => {
    fetch("/api/profile", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        const profile = data.profile as {
          trainingGoal?: string | null;
          experienceLevel?: string | null;
          workoutDaysPerWeek?: number | null;
        } | null;
        if (!profile) return;
        setForm((current) => ({
          ...current,
          goal: mapGoal(profile.trainingGoal),
          experience: profile.experienceLevel ?? current.experience,
          strengthDays: profile.workoutDaysPerWeek
            ? Math.min(6, Math.max(1, profile.workoutDaysPerWeek))
            : current.strengthDays,
        }));
      })
      .catch(() => undefined);
  }, []);

  function payload(confirm: boolean) {
    const strengthDays = form.strengthDays;
    return {
      goal: form.goal,
      experience: form.experience,
      strengthDays,
      durationMinutes: form.durationMinutes,
      equipment: form.equipment,
      location: form.equipment === "GYM" ? "GYM" : "HOME",
      upperDays: Math.max(1, Math.ceil(strengthDays / 2)),
      lowerDays: Math.max(0, Math.floor(strengthDays / 2)),
      runDays: 0,
      excluded: form.excluded.split(",").map((item) => item.trim()).filter(Boolean),
      preferredSlugs: [],
      focusMuscles: form.focusMuscles,
      confirm,
      activate: confirm ? !keepExisting : false,
    };
  }

  async function preview() {
    setLoading(true);
    const res = await fetch("/api/workouts/plan-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload(false)),
    });
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Vorschlag fehlgeschlagen");
      return;
    }
    setProposal(data.proposal as Proposal);
  }

  async function confirm() {
    setLoading(true);
    const res = await fetch("/api/workouts/plan-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload(true)),
    });
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Speichern fehlgeschlagen");
      return;
    }
    toast.success(data.plan?.isActive ? "Plan gespeichert und aktiv" : "Plan gespeichert, bisheriger Plan bleibt aktiv");
    router.push(`/workouts/plans/${data.plan.id}`);
  }

  async function confirmAndStart() {
    setLoading(true);
    const res = await fetch("/api/workouts/plan-preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload(true)),
    });
    const data = await res.json();
    if (!res.ok) {
      setLoading(false);
      toast.error(data.error ?? "Speichern fehlgeschlagen");
      return;
    }
    const planRes = await fetch(`/api/workouts/plans/${data.plan.id}`);
    const planData = await planRes.json();
    const firstDay = (planData.plan?.days as { id: string; name: string; exercises?: unknown[] }[] | undefined)?.find(
      (day) => (day.exercises?.length ?? 0) > 0
    );
    setLoading(false);
    if (!firstDay) {
      router.push(`/workouts/plans/${data.plan.id}`);
      return;
    }
    const result = await startWorkoutAndNavigate(router, {
      action: "start",
      workoutPlanId: data.plan.id,
      workoutDayId: firstDay.id,
      name: `${data.plan.name} – ${firstDay.name}`,
    });
    if (!result.ok) toast.error(result.error);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Deine Vorgaben</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className={cn("text-sm", wMuted)}>Ziel</label>
          <select className={cn("w-full rounded-lg border px-3 py-2", wInput)} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })}>
            <option value="MUSCLE_GAIN">Muskelaufbau</option>
            <option value="STRENGTH_GAIN">Kraftaufbau</option>
            <option value="FAT_LOSS">Fettabbau</option>
            <option value="RECOMP">Body Recomposition</option>
            <option value="GENERAL_FITNESS">Allgemeine Fitness</option>
          </select>
          <label className={cn("text-sm", wMuted)}>Erfahrung</label>
          <select className={cn("w-full rounded-lg border px-3 py-2", wInput)} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })}>
            <option value="BEGINNER">Anfänger</option>
            <option value="INTERMEDIATE">Fortgeschritten</option>
            <option value="ADVANCED">Erfahren</option>
            <option value="PRO">Profi</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              Trainingstage
              <Input type="number" min={1} max={6} value={form.strengthDays} onChange={(e) => setForm({ ...form, strengthDays: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              Dauer
              <Input type="number" min={20} max={120} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
            </label>
          </div>
          <select className={cn("w-full rounded-lg border px-3 py-2", wInput)} value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })}>
            <option value="GYM">Studio</option>
            <option value="HOME_GYM">Homegym</option>
            <option value="DUMBBELLS_ONLY">Nur Kurzhanteln</option>
            <option value="CALISTHENICS">Ohne Geräte</option>
          </select>
          <div className="flex flex-wrap gap-2">
            {FOCUS_OPTIONS.map((item) => {
              const active = form.focusMuscles.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "h-10 rounded-full px-3 text-xs font-medium",
                    active ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-200"
                  )}
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      focusMuscles: active
                        ? current.focusMuscles.filter((id) => id !== item.id)
                        : [...current.focusMuscles, item.id],
                    }))
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <Input
            placeholder="Ausschlüsse, z. B. burpee, machine"
            value={form.excluded}
            onChange={(e) => setForm({ ...form, excluded: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={keepExisting} onChange={(e) => setKeepExisting(e.target.checked)} />
            Bestehenden aktiven Plan behalten
          </label>
          <Button className="w-full" onClick={() => void preview()} disabled={loading}>
            {loading ? "Vorschlag wird erstellt…" : "Vorschlag anzeigen"}
          </Button>
        </CardContent>
      </Card>

      {proposal && (
        <Card>
          <CardHeader>
            <CardTitle>Wochenübersicht</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {proposal.rationale.map((line) => (
              <p key={line} className="text-sm">{line}</p>
            ))}
            {proposal.warnings.map((line) => (
              <p key={line} className="text-sm text-amber-700 dark:text-amber-300">{line}</p>
            ))}
            {proposal.days.map((day) => (
              <div key={day.name} className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="font-medium">{day.name} · ca. {day.estimatedMinutes} min</p>
                <ul className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {day.exercises.map((exercise) => (
                    <li key={`${day.name}-${exercise.name}`} className="flex items-center gap-2 py-1">
                      <ExerciseVisual name={exercise.name} muscleGroup="CHEST" variant="thumb" />
                      <span>
                        {exercise.name} · {exercise.targetSets} × {exercise.targetReps}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {proposal.alternatives.length > 0 && (
              <p className={cn("text-sm", wMuted)}>
                Alternativen: {proposal.alternatives.map((item) => item.name).join(", ")}
              </p>
            )}
            <p className="text-sm">{proposal.progression}</p>
            <Button className="w-full" disabled={loading || !proposal.ok} onClick={() => void confirm()}>
              Vorschlag speichern
            </Button>
            <Button className="w-full" variant="secondary" disabled={loading || !proposal.ok} onClick={() => void confirmAndStart()}>
              Speichern und starten
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
