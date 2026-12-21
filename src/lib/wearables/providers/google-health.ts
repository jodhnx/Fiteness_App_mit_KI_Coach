/**
 * Google Health API contract for Pixel Watch data.
 * Live calls stay disabled until an OAuth client and stored tokens exist.
 * This does not use or change the NEXFORM Google login.
 */

export const GOOGLE_HEALTH_API_BASE = "https://health.googleapis.com/v4";

export type GoogleHealthReadiness = {
  ready: boolean;
  reason: string;
};

export function googleHealthReadiness(input: {
  clientId?: string | null;
  hasStoredToken: boolean;
}): GoogleHealthReadiness {
  if (!input.clientId) {
    return {
      ready: false,
      reason: "Google-Health-OAuth-Client fehlt. Es wird keine Verbindung vorgetäuscht.",
    };
  }
  if (!input.hasStoredToken) {
    return {
      ready: false,
      reason: "Noch keine getrennte Google-Health-Autorisierung gespeichert.",
    };
  }
  return { ready: true, reason: "Autorisierung vorhanden. Abruf erst nach freigegebenem Test." };
}
