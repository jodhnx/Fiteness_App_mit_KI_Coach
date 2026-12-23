export type AdaptiveDay = {
  date: string;
  calories: number | null;
  complete: boolean;
};

export type AdaptiveWeight = {
  date: string;
  weightKg: number;
};

export type AdaptiveSuggestion = {
  ready: boolean;
  reason: string;
  currentTarget: number;
  suggestedTarget: number | null;
  deltaKcal: number | null;
  daysUsed: number;
};

const KCAL_PER_KG = 7700;

function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function suggestAdaptiveCalories(input: {
  currentTarget: number;
  goalWeeklyKg: number;
  days: AdaptiveDay[];
  weights: AdaptiveWeight[];
}): AdaptiveSuggestion {
  const completeDays = input.days.filter((day) => day.complete && day.calories != null && day.calories > 0);
  const weights = [...input.weights].sort((a, b) => a.date.localeCompare(b.date));
  if (completeDays.length < 14 || weights.length < 8) {
    return {
      ready: false,
      reason:
        "Für eine Anpassung fehlen noch vollständige Ernährungstage oder genug Gewichtsmessungen. Ein einzelnes Lebensmittel macht einen Tag nicht vollständig.",
      currentTarget: input.currentTarget,
      suggestedTarget: null,
      deltaKcal: null,
      daysUsed: completeDays.length,
    };
  }

  const window = completeDays.slice(-28);
  const recentWeights = weights.slice(-28);
  const first = average(recentWeights.slice(0, 7).map((row) => row.weightKg));
  const last = average(recentWeights.slice(-7).map((row) => row.weightKg));
  if (first == null || last == null) {
    return {
      ready: false,
      reason: "Der Gewichtstrend ist noch nicht belastbar.",
      currentTarget: input.currentTarget,
      suggestedTarget: null,
      deltaKcal: null,
      daysUsed: window.length,
    };
  }

  const spanDays = Math.max(
    14,
    Math.round(
      (new Date(recentWeights.at(-1)!.date).getTime() - new Date(recentWeights[0]!.date).getTime()) /
        86400000
    )
  );
  const actualWeekly = ((last - first) / spanDays) * 7;
  const gap = actualWeekly - input.goalWeeklyKg;
  if (Math.abs(gap) < 0.08) {
    return {
      ready: false,
      reason: "Dein Gewichtstrend liegt nah am geplanten Verlauf. Es gibt keinen Anpassungsvorschlag.",
      currentTarget: input.currentTarget,
      suggestedTarget: null,
      deltaKcal: null,
      daysUsed: window.length,
    };
  }

  const rawDelta = Math.round((gap * KCAL_PER_KG) / 7 / 50) * 50;
  const delta = Math.max(-150, Math.min(150, rawDelta === 0 ? (gap > 0 ? -50 : 50) : -rawDelta));
  const suggested = Math.max(1200, input.currentTarget + delta);
  const slower = gap > 0 && input.goalWeeklyKg <= 0;
  return {
    ready: true,
    reason: slower
      ? `Dein Gewicht entwickelt sich langsamer als geplant. Basierend auf deinen letzten ${window.length} Tagen schlagen wir eine kleine Anpassung deines Kalorienziels vor.`
      : `Dein Gewicht entwickelt sich anders als geplant. Basierend auf deinen letzten ${window.length} Tagen schlagen wir eine kleine Anpassung deines Kalorienziels vor.`,
    currentTarget: input.currentTarget,
    suggestedTarget: suggested,
    deltaKcal: suggested - input.currentTarget,
    daysUsed: window.length,
  };
}
