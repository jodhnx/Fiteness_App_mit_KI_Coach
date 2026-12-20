import type { WearableMetric } from "@/lib/wearables/constants";
import type { ConnectionStatus } from "@/lib/wearables/constants";

/** Categories the user can grant. Coach use is a separate purpose, not a category. */
export const CONSENT_CATEGORIES = [
  "activity",
  "heart",
  "sleep",
  "body",
  "workouts",
] as const;

export type ConsentCategory = (typeof CONSENT_CATEGORIES)[number];
export type ConsentPurpose = "import" | "display" | "coach";

const METRIC_CATEGORY: Record<WearableMetric, ConsentCategory> = {
  STEPS: "activity",
  ACTIVE_ENERGY: "activity",
  RESTING_ENERGY: "activity",
  DISTANCE: "activity",
  EXERCISE_DURATION: "activity",
  FLOORS_CLIMBED: "activity",
  HEART_RATE: "heart",
  RESTING_HEART_RATE: "heart",
  HRV_SDNN: "heart",
  HRV_RMSSD: "heart",
  BLOOD_OXYGEN: "heart",
  RESPIRATORY_RATE: "heart",
  VO2_MAX: "heart",
  SLEEP_DURATION: "sleep",
  BODY_WEIGHT: "body",
  BODY_FAT_PERCENTAGE: "body",
};

export type WearableConsentState = {
  status: ConnectionStatus;
  healthConsentAt: Date | null;
  healthRevokedAt: Date | null;
  coachConsentAt: Date | null;
  coachRevokedAt: Date | null;
  grantedCategories: readonly ConsentCategory[];
};

export class ConsentDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConsentDeniedError";
  }
}

export function categoryForMetric(metric: WearableMetric): ConsentCategory {
  return METRIC_CATEGORY[metric];
}

/**
 * Blocks import, display and coach use when consent is missing or revoked.
 * Does not send data anywhere. Coach requires its own timestamp.
 */
export function assertWearableConsent(
  state: WearableConsentState,
  purpose: ConsentPurpose,
  category: ConsentCategory
): void {
  if (state.status === "DISCONNECTED") {
    throw new ConsentDeniedError("Verbindung ist getrennt");
  }
  if (state.healthRevokedAt) {
    throw new ConsentDeniedError("Gesundheitsfreigabe wurde widerrufen");
  }
  if (!state.healthConsentAt) {
    throw new ConsentDeniedError("Keine Gesundheitsfreigabe");
  }
  if (!state.grantedCategories.includes(category)) {
    throw new ConsentDeniedError(`Kategorie ${category} ist nicht freigegeben`);
  }
  if (purpose === "coach") {
    if (state.coachRevokedAt || !state.coachConsentAt) {
      throw new ConsentDeniedError("Keine separate Freigabe für den Coach");
    }
  }
}
