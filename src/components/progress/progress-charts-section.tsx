"use client";

import { memo, useMemo, useState } from "react";
import { LazyStatChart } from "@/components/charts/lazy-stat-chart";
import { LazyWeightTrendChart } from "@/components/progress/lazy-weight-trend-chart";
import { Flame, Beef, Dumbbell, Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  aggregateNutrition,
  aggregateSumByRange,
  averageOf,
  type ChartRange,
  type NutritionPoint,
} from "@/lib/progress-chart-utils";
import { useLocaleUnits } from "@/components/providers/locale-units-provider";
import { displayEnergy, kgToLb } from "@/lib/units";
import { getPrefetchedCharts } from "@/lib/progress-chart-prefetch";

type TrendPoint = { date: string; label: string; value: number };

type Props = {
  nutritionTrend: NutritionPoint[];
  calorieTarget: number;
  proteinTargetG: number;
  weightChartPoints: { label: string; value: number; trend: number }[];
  trainingVolumeTrend: TrendPoint[];
  trainingFrequencyTrend: TrendPoint[];
  trainingDurationTrend?: TrendPoint[];
  /** When false, weight chart is omitted (shown elsewhere on the page). */
  showWeightChart?: boolean;
};

const PERIODS: { id: ChartRange; label: string }[] = [
  { id: "day", label: "Tag" },
  { id: "week", label: "Woche" },
  { id: "month", label: "Monat" },
  { id: "year", label: "Jahr" },
  { id: "all", label: "Gesamt" },
];

function ChartPeriodBar({
  value,
  onChange,
}: {
  value: ChartRange;
  onChange: (r: ChartRange) => void;
}) {
  return (
    <div
      className="grid w-full grid-cols-5 gap-0.5 rounded-lg bg-zinc-100/90 p-0.5 dark:bg-zinc-800/80"
      role="group"
      aria-label="Zeitraum"
    >
      {PERIODS.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onChange(p.id)}
          className={cn(
            "min-w-0 rounded-md px-0.5 py-1 text-center text-[10px] font-semibold leading-tight tracking-tight transition-colors sm:text-[11px]",
            value === p.id
              ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
              : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

export const ProgressChartsSection = memo(function ProgressChartsSection({
  nutritionTrend,
  calorieTarget,
  proteinTargetG,
  weightChartPoints,
  trainingVolumeTrend,
  trainingFrequencyTrend,
  trainingDurationTrend = [],
  showWeightChart = true,
}: Props) {
  const { locale, units, t } = useLocaleUnits();
  const [caloriePeriod, setCaloriePeriod] = useState<ChartRange>("week");
  const [proteinPeriod, setProteinPeriod] = useState<ChartRange>("week");
  const [volumePeriod, setVolumePeriod] = useState<ChartRange>("week");
  const [frequencyPeriod, setFrequencyPeriod] = useState<ChartRange>("week");
  const [durationPeriod, setDurationPeriod] = useState<ChartRange>("week");

  const prefetched = useMemo(() => getPrefetchedCharts(), []);

  const calorieData = useMemo(() => {
    if (nutritionTrend.length) return aggregateNutrition(nutritionTrend, caloriePeriod, "calories");
    return prefetched?.calories[caloriePeriod] ?? [];
  }, [prefetched, nutritionTrend, caloriePeriod]);

  const proteinData = useMemo(() => {
    if (nutritionTrend.length) return aggregateNutrition(nutritionTrend, proteinPeriod, "proteinG");
    return prefetched?.protein[proteinPeriod] ?? [];
  }, [prefetched, nutritionTrend, proteinPeriod]);

  const volumeData = useMemo(() => {
    if (trainingVolumeTrend.length) return aggregateSumByRange(trainingVolumeTrend, volumePeriod);
    return prefetched?.volume[volumePeriod] ?? [];
  }, [prefetched, trainingVolumeTrend, volumePeriod]);

  const frequencyData = useMemo(() => {
    if (trainingFrequencyTrend.length) return aggregateSumByRange(trainingFrequencyTrend, frequencyPeriod);
    return prefetched?.frequency[frequencyPeriod] ?? [];
  }, [prefetched, trainingFrequencyTrend, frequencyPeriod]);

  const durationData = useMemo(
    () => aggregateSumByRange(trainingDurationTrend, durationPeriod),
    [trainingDurationTrend, durationPeriod]
  );

  return (
    <div className="space-y-4">
      <div className="card-premium space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 shrink-0 text-orange-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            {t("progress.calories")}
          </h2>
        </div>
        <ChartPeriodBar value={caloriePeriod} onChange={setCaloriePeriod} />
        {calorieTarget > 0 && (
          <p className="text-xs text-zinc-500">
            {t("progress.target")}: {displayEnergy(calorieTarget, units.energy, locale)} / Tag
            {averageOf(calorieData) != null
              ? ` · ${t("progress.average")}: ${displayEnergy(averageOf(calorieData) ?? 0, units.energy, locale)}`
              : ""}
          </p>
        )}
        {calorieData.length > 0 ? (
          <LazyStatChart
            data={calorieData}
            type="area"
            color="#f97316"
            unit={units.energy === "kj" ? "kJ" : "kcal"}
            target={calorieTarget}
          />
        ) : (
          <p className="py-6 text-center text-sm text-zinc-500">
            Noch keine Kaloriendaten.
          </p>
        )}
      </div>

      <div className="card-premium space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Beef className="h-4 w-4 shrink-0 text-rose-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            {t("progress.protein")}
          </h2>
        </div>
        <ChartPeriodBar value={proteinPeriod} onChange={setProteinPeriod} />
        {proteinTargetG > 0 && (
          <p className="text-xs text-zinc-500">
            {t("progress.target")}: {proteinTargetG} g / Tag
            {averageOf(proteinData) != null
              ? ` · ${t("progress.average")}: ${averageOf(proteinData)} g`
              : ""}
          </p>
        )}
        {proteinData.length > 0 ? (
          <LazyStatChart data={proteinData} type="bar" color="#fb7185" unit="g" target={proteinTargetG} />
        ) : (
          <p className="py-6 text-center text-sm text-zinc-500">
            Noch keine Proteindaten.
          </p>
        )}
      </div>

      {showWeightChart ? (
        <div className="card-premium space-y-3 p-4">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Gewichtsentwicklung
          </h2>
          <LazyWeightTrendChart data={weightChartPoints} />
        </div>
      ) : null}

      <div className="card-premium space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-4 w-4 shrink-0 text-cyan-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            {t("progress.volume")}
          </h2>
        </div>
        <ChartPeriodBar value={volumePeriod} onChange={setVolumePeriod} />
        {volumeData.length > 0 ? (
          <LazyStatChart
            data={volumeData.map((point) => ({
              ...point,
              value:
                units.trainingWeight === "lb"
                  ? Math.round(kgToLb(point.value))
                  : point.value,
            }))}
            type="bar"
            color="#22d3ee"
            unit={units.trainingWeight}
          />
        ) : (
          <p className="py-4 text-center text-sm text-zinc-500">
            Noch kein Volumen erfasst.
          </p>
        )}
      </div>

      <div className="card-premium space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0 text-violet-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            {t("progress.frequency")}
          </h2>
        </div>
        <ChartPeriodBar value={frequencyPeriod} onChange={setFrequencyPeriod} />
        {frequencyData.length > 0 ? (
          <LazyStatChart
            data={frequencyData}
            type="bar"
            color="#a78bfa"
            unit=""
            integers
          />
        ) : (
          <p className="py-4 text-center text-sm text-zinc-500">
            Noch keine Workouts.
          </p>
        )}
      </div>

      <div className="card-premium space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Trainingsdauer
          </h2>
        </div>
        <ChartPeriodBar value={durationPeriod} onChange={setDurationPeriod} />
        {durationData.length > 0 ? (
          <LazyStatChart data={durationData} type="bar" color="#34d399" unit="min" integers />
        ) : (
          <p className="py-4 text-center text-sm text-zinc-500">
            Noch keine Trainingsdauer erfasst.
          </p>
        )}
      </div>
    </div>
  );
});
