const STALE_MS = 36 * 60 * 60 * 1000;

export type SetupStatusLabel =
  | "Einrichtung erforderlich"
  | "Wartet auf Daten"
  | "Verbunden"
  | "Veraltet"
  | "Getrennt"
  | "Fehler";

export function wearableSetupStatus(input: {
  status?: string | null;
  lastSyncAt?: string | Date | null;
  lastErrorCode?: string | null;
}): { label: SetupStatusLabel; action: string } {
  if (!input.status || input.status === "NOT_CONFIGURED") {
    return {
      label: "Einrichtung erforderlich",
      action: "Uhr, Telefon und Health Auto Export einrichten.",
    };
  }
  if (input.status === "DISCONNECTED") {
    return {
      label: "Getrennt",
      action: "Neue Verbindung vorbereiten. Gespeicherte Daten bleiben, bis du sie löschst.",
    };
  }
  if (input.status === "ERROR" || input.lastErrorCode) {
    return {
      label: "Fehler",
      action: "Letzten Export in Health Auto Export prüfen und den Status hier neu laden.",
    };
  }
  if (input.status === "CONNECTED" && input.lastSyncAt) {
    const age = Date.now() - new Date(input.lastSyncAt).getTime();
    if (age > STALE_MS) {
      return {
        label: "Veraltet",
        action: "Am iPhone einen neuen Export starten. NEXFORM lädt danach nur den Status.",
      };
    }
    return {
      label: "Verbunden",
      action: "Ein authentifizierter Import wurde gespeichert.",
    };
  }
  return {
    label: "Wartet auf Daten",
    action: "Token in Health Auto Export eintragen und den ersten Export starten.",
  };
}
