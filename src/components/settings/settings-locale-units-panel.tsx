"use client";

import { useLocaleUnits } from "@/components/providers/locale-units-provider";
import {
  IMPERIAL_UNITS,
  METRIC_UNITS,
  type UnitPreferences,
  type UnitSystem,
} from "@/lib/units";
import { cn } from "@/lib/utils";

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-zinc-500">{label}</span>
      <select
        className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-zinc-900"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SettingsLocaleUnitsPanel() {
  const { locale, units, setLocale, setUnits, t } = useLocaleUnits();

  function applySystem(system: UnitSystem) {
    if (system === "metric") setUnits({ ...METRIC_UNITS });
    else if (system === "imperial") setUnits({ ...IMPERIAL_UNITS });
    else setUnits({ ...units, system: "custom" });
  }

  function patch(partial: Partial<UnitPreferences>) {
    setUnits({ ...units, ...partial, system: "custom" });
  }

  return (
    <section className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
        {t("settings.localeUnits")}
      </h2>
      <Choice
        label={t("settings.language")}
        value={locale}
        options={[
          { id: "de", label: "Deutsch" },
          { id: "en", label: "English" },
        ]}
        onChange={(id) => setLocale(id === "en" ? "en" : "de")}
      />
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["metric", t("settings.metric")],
            ["imperial", t("settings.imperial")],
            ["custom", t("settings.custom")],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={cn(
              "h-11 rounded-xl px-2 text-xs font-semibold",
              units.system === id
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-200"
            )}
            onClick={() => applySystem(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Choice label="Körpergewicht" value={units.bodyWeight} options={[{ id: "kg", label: "kg" }, { id: "lb", label: "lb" }]} onChange={(id) => patch({ bodyWeight: id === "lb" ? "lb" : "kg" })} />
        <Choice label="Trainingsgewicht" value={units.trainingWeight} options={[{ id: "kg", label: "kg" }, { id: "lb", label: "lb" }]} onChange={(id) => patch({ trainingWeight: id === "lb" ? "lb" : "kg" })} />
        <Choice label="Körpergröße" value={units.height} options={[{ id: "cm", label: "cm" }, { id: "ft_in", label: "ft/in" }]} onChange={(id) => patch({ height: id === "ft_in" ? "ft_in" : "cm" })} />
        <Choice label="Körpermaße" value={units.bodyMeasure} options={[{ id: "cm", label: "cm" }, { id: "in", label: "in" }]} onChange={(id) => patch({ bodyMeasure: id === "in" ? "in" : "cm" })} />
        <Choice label="Distanz" value={units.distance} options={[{ id: "km", label: "km" }, { id: "mi", label: "mi" }]} onChange={(id) => patch({ distance: id === "mi" ? "mi" : "km" })} />
        <Choice label="Geschwindigkeit" value={units.speed} options={[{ id: "kmh", label: "km/h" }, { id: "mph", label: "mph" }]} onChange={(id) => patch({ speed: id === "mph" ? "mph" : "kmh" })} />
        <Choice label="Lauftempo" value={units.pace} options={[{ id: "min_km", label: "min/km" }, { id: "min_mi", label: "min/mi" }]} onChange={(id) => patch({ pace: id === "min_mi" ? "min_mi" : "min_km" })} />
        <Choice label="Flüssigkeiten" value={units.fluid} options={[{ id: "ml", label: "ml/l" }, { id: "floz", label: "fl oz" }]} onChange={(id) => patch({ fluid: id === "floz" ? "floz" : "ml" })} />
        <Choice label="Lebensmittelgewicht" value={units.foodMass} options={[{ id: "g", label: "g" }, { id: "oz", label: "oz" }]} onChange={(id) => patch({ foodMass: id === "oz" ? "oz" : "g" })} />
        <Choice label="Energie" value={units.energy} options={[{ id: "kcal", label: "kcal" }, { id: "kj", label: "kJ" }]} onChange={(id) => patch({ energy: id === "kj" ? "kj" : "kcal" })} />
      </div>
    </section>
  );
}
