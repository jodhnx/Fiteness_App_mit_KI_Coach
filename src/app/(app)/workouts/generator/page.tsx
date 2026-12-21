"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WorkoutNav } from "@/components/workout/workout-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { wInput, wMuted, wTitle } from "@/lib/workout-ui";
import { cn } from "@/lib/utils";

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

export default function PlanGeneratorPage() {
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
  });

  function payload(confirm: boolean) {
    return {
      goal: form.goal,
      experience: form.experience,
      strengthDays: form.strengthDays,
      durationMinutes: form.durationMinutes,
      equipment: form.equipment,
      location: form.location,
      upperDays: form.upperDays,
      lowerDays: form.lowerDays,
      runDays: form.runDays,
      excluded: form.excluded.split(",").map((item) => item.trim()).filter(Boolean),
      preferredSlugs: [],
      focusMuscles: [],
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

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className={cn("text-3xl font-bold flex items-center gap-2", wTitle)}>
        <Sparkles className="text-cyan-400" /> Plan erstellen lassen
      </h1>
      <WorkoutNav />
      <Card>
        <CardHeader>
          <CardTitle>Deine Vorgaben</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className={cn("text-sm", wMuted)}>
            Der Vorschlag kommt aus lokalen Regeln und dem Übungskatalog. Es wird kein Modell aufgerufen.
          </p>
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
              Krafttage
              <Input type="number" min={1} max={6} value={form.strengthDays} onChange={(e) => setForm({ ...form, strengthDays: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              Minuten
              <Input type="number" min={20} max={120} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              Oberkörper
              <Input type="number" min={0} max={6} value={form.upperDays} onChange={(e) => setForm({ ...form, upperDays: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              Unterkörper
              <Input type="number" min={0} max={6} value={form.lowerDays} onChange={(e) => setForm({ ...form, lowerDays: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              Läufe
              <Input type="number" min={0} max={4} value={form.runDays} onChange={(e) => setForm({ ...form, runDays: Number(e.target.value) })} />
            </label>
          </div>
          <select className={cn("w-full rounded-lg border px-3 py-2", wInput)} value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })}>
            <option value="GYM">Studio</option>
            <option value="HOME_GYM">Homegym</option>
            <option value="DUMBBELLS_ONLY">Nur Kurzhanteln</option>
            <option value="CALISTHENICS">Ohne Geräte</option>
          </select>
          <select className={cn("w-full rounded-lg border px-3 py-2", wInput)} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
            <option value="GYM">Ort: Studio</option>
            <option value="HOME">Ort: Zuhause</option>
          </select>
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
                    <li key={`${day.name}-${exercise.name}`}>
                      {exercise.name} · {exercise.targetSets} × {exercise.targetReps}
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}
