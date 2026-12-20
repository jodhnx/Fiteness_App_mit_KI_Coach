export type RecoverySignal = {
  name: string;
  available: boolean;
  fresh: boolean;
  method: string;
  detail: string;
};

export type WearableRecoveryInput = {
  now: Date;
  sleepWakeDay: string | null;
  sleepDurationSec: number | null;
  steps: number | null;
  stepsDay: string | null;
  restingHeartRate: number | null;
  restingMeasuredAt: Date | null;
  hrvSdnnMs: number | null;
  hrvRmssdMs: number | null;
  hrvMeasuredAt: Date | null;
  consented: { sleep: boolean; activity: boolean; heart: boolean };
};

export type WearableRecoveryReport = {
  /** Wearable data never produces a medical or readiness score. */
  score: null;
  signals: RecoverySignal[];
};

const STALE_MS = 36 * 60 * 60 * 1000;

function fresh(at: Date | null, now: Date): boolean {
  if (!at) return false;
  return now.getTime() - at.getTime() <= STALE_MS;
}

function yesterday(now: Date): string {
  const day = new Date(now);
  day.setDate(day.getDate() - 1);
  const y = day.getFullYear();
  const m = String(day.getMonth() + 1).padStart(2, "0");
  const d = String(day.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Lists only supplied measurements. Missing consent or values stay unavailable. */
export function buildWearableRecoveryReport(input: WearableRecoveryInput): WearableRecoveryReport {
  const sleepFresh =
    input.sleepWakeDay != null && input.sleepWakeDay >= yesterday(input.now);
  const signals: RecoverySignal[] = [
    {
      name: "Schlaf",
      available: input.consented.sleep && input.sleepDurationSec != null,
      fresh: sleepFresh,
      method: "Dauer der letzten importierten Nacht, zugeordnet zum Aufwachtag",
      detail:
        input.consented.sleep && input.sleepDurationSec != null
          ? `${Math.round(input.sleepDurationSec / 60)} min${sleepFresh ? "" : ", veraltet"}`
          : input.consented.sleep
            ? "Kein Import"
            : "Keine Freigabe",
    },
    {
      name: "Schritte",
      available: input.consented.activity && input.steps != null,
      fresh: input.stepsDay != null && input.stepsDay >= yesterday(input.now),
      method: "Tagesaggregate ohne Addition widersprüchlicher Quellen",
      detail:
        input.consented.activity && input.steps != null
          ? `${input.steps} Schritte`
          : input.consented.activity
            ? "Kein Import"
            : "Keine Freigabe",
    },
    {
      name: "Ruhepuls",
      available: input.consented.heart && input.restingHeartRate != null,
      fresh: fresh(input.restingMeasuredAt, input.now),
      method: "Gespeicherter Ruhepuls, nicht aus der Belastungsherzfrequenz abgeleitet",
      detail:
        input.consented.heart && input.restingHeartRate != null
          ? `${input.restingHeartRate} bpm`
          : input.consented.heart
            ? "Kein Import"
            : "Keine Freigabe",
    },
    {
      name: "HRV",
      available: input.consented.heart && (input.hrvSdnnMs != null || input.hrvRmssdMs != null),
      fresh: fresh(input.hrvMeasuredAt, input.now),
      method: "SDNN und RMSSD bleiben getrennt und werden nicht in einen Score verrechnet",
      detail: !input.consented.heart
        ? "Keine Freigabe"
        : [
            input.hrvSdnnMs != null ? `SDNN ${input.hrvSdnnMs} ms` : null,
            input.hrvRmssdMs != null ? `RMSSD ${input.hrvRmssdMs} ms` : null,
          ]
            .filter(Boolean)
            .join(", ") || "Kein Import",
    },
  ];
  return { score: null, signals };
}
