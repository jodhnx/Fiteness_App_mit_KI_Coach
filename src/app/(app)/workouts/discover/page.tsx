"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PlanGeneratorPanel } from "@/components/workouts/plan-generator-panel";
import { PlanConfigurator } from "@/components/workouts/plan-configurator";
import { CatalogBrowseGrid, type QuickPlanFilter } from "@/components/workouts/catalog-browse-grid";
import { WorkoutBackLink } from "@/components/workout/workout-back-link";
import { wMuted, wTitle } from "@/lib/workout-ui";
import { cn } from "@/lib/utils";

type Tab = "ai" | "templates";

function DiscoverPlansInner() {
  const params = useSearchParams();
  const initial: Tab = params.get("tab") === "templates" ? "templates" : "ai";
  const [tab, setTab] = useState<Tab>(initial);
  const [quickFilter, setQuickFilter] = useState<QuickPlanFilter>("ALL");
  const tabs = useMemo(
    () =>
      [
        { id: "ai" as const, label: "Mit KI erstellen" },
        { id: "templates" as const, label: "Vorlagen" },
      ] as const,
    []
  );

  return (
    <div className="space-y-5 pb-8 max-w-lg mx-auto">
      <WorkoutBackLink />
      <div>
        <h1 className={cn("text-xl font-bold", wTitle)}>Trainingsplan entdecken</h1>
        <p className={cn("text-sm mt-1", wMuted)}>
          Persönlichen Vorschlag erzeugen oder eine fertige Vorlage wählen.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1 dark:bg-zinc-900">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "min-h-11 rounded-xl text-sm font-semibold",
              tab === item.id
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-zinc-500"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === "ai" ? (
        <PlanGeneratorPanel />
      ) : (
        <div className="space-y-6">
          <PlanConfigurator embedded />
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
            <CatalogBrowseGrid quickFilter={quickFilter} onQuickFilter={setQuickFilter} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function DiscoverPlansPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Laden…</p>}>
      <DiscoverPlansInner />
    </Suspense>
  );
}
