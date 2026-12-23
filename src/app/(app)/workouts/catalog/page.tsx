"use client";

import { useState } from "react";
import { PlanConfigurator } from "@/components/workouts/plan-configurator";
import { CatalogBrowseGrid, type QuickPlanFilter } from "@/components/workouts/catalog-browse-grid";
import { wMuted, wTitle } from "@/lib/workout-ui";
import { cn } from "@/lib/utils";

export default function PlanCatalogPage() {
  const [quickFilter, setQuickFilter] = useState<QuickPlanFilter>("ALL");

  return (
    <div className="space-y-6 pb-8 max-w-lg mx-auto">
      <div>
        <h1 className={cn("text-xl font-bold", wTitle)}>Vorgefertigte Pläne</h1>
        <p className={cn("text-sm mt-1", wMuted)}>
          Wähle einen Plan oder konfiguriere deinen eigenen.
        </p>
      </div>

      <PlanConfigurator embedded />
      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
        <CatalogBrowseGrid quickFilter={quickFilter} onQuickFilter={setQuickFilter} />
      </div>
    </div>
  );
}
