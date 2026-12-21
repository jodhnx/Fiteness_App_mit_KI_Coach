"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { invalidateCache } from "@/lib/client-cache";
import { WEARABLE_REFRESH_EVENT } from "@/lib/wearables/day-client";
import { Button } from "@/components/ui/button";
import { CONSENT_CATEGORIES, type ConsentCategory } from "@/lib/wearables/consent";
import { wearableSetupStatus } from "@/lib/wearables/setup-status";

type ConnectionRow = {
  id: string;
  provider: string;
  displayName: string | null;
  status: string;
  isActive: boolean;
  lastSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  lastErrorCode: string | null;
};

const LABELS: Record<ConsentCategory, string> = {
  activity: "Aktivität (Schritte, Energie, Distanz)",
  heart: "Herzfrequenz und HRV",
  sleep: "Schlaf",
  body: "Gewicht und Körperfett",
  workouts: "Trainingsaktivitäten",
};

function formatWhen(value: string | null) {
  if (!value) return "noch keiner";
  return new Date(value).toLocaleString("de-DE");
}

export function HealthAutoExportPanel() {
  const [connection, setConnection] = useState<ConnectionRow | null>(null);
  const [categories, setCategories] = useState<ConsentCategory[]>([]);
  const [allowCoach, setAllowCoach] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/wearables/connections", { credentials: "include" });
    if (!res.ok) return;
    const data = await res.json();
    const row = (data.connections as ConnectionRow[] | undefined)?.find(
      (item) => item.provider === "HEALTH_AUTO_EXPORT"
    );
    setConnection(row ?? null);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createConnection() {
    setBusy(true);
    try {
      const res = await fetch("/api/wearables/connections", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: "Health Auto Export" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Einrichtung fehlgeschlagen");
        return;
      }
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function saveConsent(revoke = false) {
    if (!connection) return;
    setBusy(true);
    try {
      const res = await fetch("/api/wearables/consent", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          revoke
            ? { connectionId: connection.id, revoke: true }
            : { connectionId: connection.id, categories, allowCoach }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Einwilligung fehlgeschlagen");
        return;
      }
      toast.success(revoke ? "Einwilligung widerrufen" : "Einwilligung gespeichert");
      window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
    } finally {
      setBusy(false);
    }
  }

  async function issueToken(rotate: boolean) {
    if (!connection) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/wearables/connections/${connection.id}/token`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotate }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Token fehlgeschlagen");
        return;
      }
      setToken(data.token as string);
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!connection) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/wearables/connections/${connection.id}/disconnect`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Trennen fehlgeschlagen");
        return;
      }
      setToken(null);
      invalidateCache("wearables-list");
      invalidateCache("health-dashboard");
      window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function deleteImported() {
    if (!connection) return;
    const typed = window.prompt('Importierte Daten dieser Verbindung löschen? Tippe LÖSCHEN.');
    if (typed !== "LÖSCHEN") return;
    setBusy(true);
    try {
      const res = await fetch(`/api/wearables/connections/${connection.id}/data`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "LÖSCHEN" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Löschen fehlgeschlagen");
        return;
      }
      invalidateCache("wearables-list");
      invalidateCache("health-dashboard");
      window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
      toast.success("Importierte Daten gelöscht. Die Verbindung bleibt bestehen.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card-premium space-y-3 p-4">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
          Health Auto Export
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Amazfit oder Apple Watch schreiben nach Apple Health. Die iPhone-App Health Auto
          Export sendet die freigegebenen Daten an NEXFORM. Diese Seite kann HealthKit nicht
          selbst auslesen.
        </p>
      </div>

      <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
        {wearableSetupStatus({
          status: connection?.status,
          lastSyncAt: connection?.lastSyncAt,
          lastErrorCode: connection?.lastErrorCode,
        }).label}
      </p>
      <p className="text-xs text-zinc-500">
        {wearableSetupStatus({
          status: connection?.status,
          lastSyncAt: connection?.lastSyncAt,
          lastErrorCode: connection?.lastErrorCode,
        }).action}
      </p>
      <p className="text-xs text-zinc-500">
        Letzter Versuch: {formatWhen(connection?.lastSyncAttemptAt ?? null)}
      </p>
      <p className="text-xs text-zinc-500">
        Letzter Erfolg: {formatWhen(connection?.lastSyncAt ?? null)}
      </p>
      <p className="text-xs text-zinc-500">Quelle: Health Auto Export, nach dem Import am iPhone</p>

      {!connection ? (
        <Button type="button" disabled={busy} onClick={() => void createConnection()}>
          Verbindung vorbereiten
        </Button>
      ) : (
        <>
          <fieldset className="space-y-2" disabled={connection.status === "DISCONNECTED"}>
            <legend className="text-xs font-semibold text-zinc-500">Einwilligung</legend>
            {CONSENT_CATEGORIES.map((category) => (
              <label key={category} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={categories.includes(category)}
                  onChange={(event) => {
                    setCategories((current) =>
                      event.target.checked
                        ? [...current, category]
                        : current.filter((item) => item !== category)
                    );
                  }}
                />
                <span>{LABELS[category]}</span>
              </label>
            ))}
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowCoach}
                onChange={(event) => setAllowCoach(event.target.checked)}
              />
              <span>Coach darf diese Daten verwenden. Standardmäßig aus.</span>
            </label>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={() => void saveConsent(false)}>
              Einwilligung speichern
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void saveConsent(true)}>
              Widerrufen
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void issueToken(false)}>
              Token einmal anzeigen
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void issueToken(true)}>
              Token erneuern
            </Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => void load()}>
              Status neu laden
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void disconnect()}>
              Trennen
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void deleteImported()}>
              Importierte Daten löschen
            </Button>
          </div>
          {token ? (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="text-xs text-amber-800 dark:text-amber-200">
                Dieses Token wird nur jetzt angezeigt und nicht im Browser gespeichert. Kopiere es
                in den Authorization-Header von Health Auto Export.
              </p>
              <p className="break-all font-mono text-xs">{token}</p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  void navigator.clipboard.writeText(token);
                  toast.success("Token kopiert");
                }}
              >
                Kopieren
              </Button>
            </div>
          ) : null}
          <p className="text-xs leading-relaxed text-zinc-500">
            NEXFORM startet keinen Abruf aus Apple Health. Öffne Health Auto Export und starte dort
            den Export an POST /api/wearables/import/health-auto-export. Danach lädst du den Status
            hier neu.
          </p>
        </>
      )}
    </section>
  );
}
