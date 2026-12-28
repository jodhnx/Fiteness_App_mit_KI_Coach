"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  Unlink,
  Watch,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { invalidateCache } from "@/lib/client-cache";
import { cn } from "@/lib/utils";
import { CONSENT_CATEGORIES, type ConsentCategory } from "@/lib/wearables/consent";
import { WEARABLE_REFRESH_EVENT } from "@/lib/wearables/day-client";
import { wearableSetupStatus } from "@/lib/wearables/setup-status";

type LastImport = {
  startedAt: string;
  status: string;
  createdCount: number;
  updatedCount: number;
  duplicateCount: number;
  invalidCount: number;
  errorCode: string | null;
};

type Connection = {
  id: string;
  provider: string;
  status: string;
  lastSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  lastErrorCode: string | null;
  grantedCategories: string | null;
  healthConsentAt: string | null;
  healthRevokedAt: string | null;
  coachConsentAt: string | null;
  lastImport: LastImport | null;
};

type Device = "amazfit" | "apple" | "other";

const IMPORT_PATH = "/api/wearables/import/health-auto-export";
const POLL_MS = 4_000;

const DEVICES: { id: Device; title: string; text: string; prepare: string }[] = [
  {
    id: "amazfit",
    title: "Amazfit",
    text: "Über die Zepp-App am iPhone",
    prepare: "In Zepp: Profil → Apps von Drittanbietern → Apple Health. Schalte dort alle gewünschten Werte ein.",
  },
  {
    id: "apple",
    title: "Apple Watch",
    text: "Schreibt direkt in Apple Health",
    prepare: "Die Apple Watch überträgt automatisch in Apple Health. Hier musst du nichts einstellen.",
  },
  {
    id: "other",
    title: "Andere Uhr mit Apple Health",
    text: "Zum Beispiel Garmin oder Withings",
    prepare: "Öffne die App deines Herstellers und erlaube ihr, Daten in Apple Health zu schreiben.",
  },
];

const CATEGORY_LABELS: Record<ConsentCategory, { title: string; text: string }> = {
  activity: { title: "Aktivität", text: "Schritte, aktive Energie, Distanz, Stockwerke" },
  heart: { title: "Herz", text: "Puls, Ruhepuls, HRV, Sauerstoff, Atemfrequenz" },
  sleep: { title: "Schlaf", text: "Dauer und Schlafphasen" },
  body: { title: "Körper", text: "Gewicht und Körperfett" },
  workouts: { title: "Trainings", text: "Aufgezeichnete Einheiten der Uhr" },
};

const ERROR_HELP: Record<string, string> = {
  CONSENT: "Der Export kam an, aber die Kategorie ist nicht freigegeben. Gib sie in Schritt 2 frei.",
  TIME: "Stelle in Health Auto Export Time Grouping auf Day oder Hour und starte den Export erneut.",
  PAYLOAD: "Wähle in Health Auto Export das Format JSON und Export Version 2.",
  EMPTY: "Der Export enthielt keine passenden Messwerte. Wähle zum Beispiel Step Count und Heart Rate aus.",
  IMPORT: "Die Daten konnten nicht gespeichert werden. Starte den Export noch einmal.",
};

function formatWhen(value: string | null) {
  if (!value) return "noch nie";
  return new Date(value).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
}

async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Das hat nicht geklappt. Bitte erneut versuchen.");
  return data;
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-white/10 dark:bg-white/[0.04]">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <p className="min-w-0 flex-1 break-all font-mono text-[13px] text-zinc-900 dark:text-white">{value}</p>
        <button
          type="button"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-white"
          onClick={() => {
            navigator.clipboard
              .writeText(value)
              .then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              })
              .catch(() => toast.error("Kopieren nicht möglich. Halte den Text gedrückt und kopiere ihn."));
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Kopiert" : "Kopieren"}
        </button>
      </div>
    </div>
  );
}

export function SmartwatchSetup() {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [device, setDevice] = useState<Device>("amazfit");
  const [categories, setCategories] = useState<ConsentCategory[]>(["activity", "heart", "sleep"]);
  const [allowCoach, setAllowCoach] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const testStartedAt = useRef(0);

  useBodyScrollLock(open);

  const load = useCallback(async () => {
    try {
      const data = await api<{ connections: Connection[] }>("/api/wearables/connections");
      const row = data.connections.find((item) => item.provider === "HEALTH_AUTO_EXPORT") ?? null;
      setConnection(row);
      return row;
    } catch {
      return null;
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // The iPhone starts the export. NEXFORM only watches the stored result.
  useEffect(() => {
    if (!open || step !== 3) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [open, step, load]);

  const lastImport = connection?.lastImport ?? null;
  const freshImport =
    lastImport && new Date(lastImport.startedAt).getTime() >= testStartedAt.current ? lastImport : null;
  const received = freshImport?.status === "SUCCESS";

  useEffect(() => {
    if (!received) return;
    invalidateCache("wearables-list");
    invalidateCache("health-dashboard");
    window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
  }, [received]);

  const status = wearableSetupStatus({
    status: connection?.status,
    lastSyncAt: connection?.lastSyncAt,
    lastErrorCode: connection?.lastErrorCode,
  });
  const connected = connection != null && connection.status !== "DISCONNECTED";
  const importUrl = typeof window === "undefined" ? IMPORT_PATH : `${window.location.origin}${IMPORT_PATH}`;
  const insecure = typeof window !== "undefined" && window.location.protocol !== "https:";
  const selectedDevice = useMemo(() => DEVICES.find((item) => item.id === device)!, [device]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Netzwerkfehler");
    } finally {
      setBusy(false);
    }
  }

  function openWizard(atStep = 0) {
    const granted = (connection?.grantedCategories ?? "")
      .split(",")
      .filter((item): item is ConsentCategory => (CONSENT_CATEGORIES as readonly string[]).includes(item));
    if (granted.length) setCategories(granted);
    setAllowCoach(Boolean(connection?.coachConsentAt));
    setToken(null);
    testStartedAt.current = Date.now();
    setStep(atStep);
    setOpen(true);
  }

  const saveConsentAndToken = () =>
    run(async () => {
      const created = await api<{ connection: { id: string } }>("/api/wearables/connections", {});
      const connectionId = created.connection.id;
      await api("/api/wearables/consent", { connectionId, categories, allowCoach });
      // A working token is only replaced on request, otherwise the iPhone setup would break.
      if (!connection?.lastSyncAt || connection.status === "DISCONNECTED") {
        const issued = await api<{ token: string }>(`/api/wearables/connections/${connectionId}/token`, { rotate: true });
        setToken(issued.token);
      }
      await load();
      setStep(2);
    });

  const renewToken = () =>
    run(async () => {
      if (!connection) return;
      const issued = await api<{ token: string }>(`/api/wearables/connections/${connection.id}/token`, { rotate: true });
      setToken(issued.token);
      toast.success("Neuer Schlüssel erstellt. Der alte gilt nicht mehr.");
    });

  const disconnect = () =>
    run(async () => {
      if (!connection) return;
      if (!window.confirm("Uhr trennen? Bereits gespeicherte Daten bleiben erhalten.")) return;
      await api(`/api/wearables/connections/${connection.id}/disconnect`, {});
      invalidateCache("wearables-list");
      invalidateCache("health-dashboard");
      window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
      await load();
    });

  const deleteData = () =>
    run(async () => {
      if (!connection) return;
      if (window.prompt("Alle importierten Uhrdaten löschen? Tippe LÖSCHEN.") !== "LÖSCHEN") return;
      await api(`/api/wearables/connections/${connection.id}/data`, { confirm: "LÖSCHEN" });
      invalidateCache("wearables-list");
      invalidateCache("health-dashboard");
      window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
      toast.success("Importierte Daten gelöscht");
      await load();
    });

  const tone =
    status.label === "Verbunden"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : status.label === "Fehler"
        ? "bg-red-500/10 text-red-700 dark:text-red-300"
        : "bg-amber-500/10 text-amber-800 dark:text-amber-300";

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-zinc-900/80 dark:shadow-none">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Watch className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold text-zinc-900 dark:text-white">Smartwatch</h2>
            {connection ? (
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", tone)}>{status.label}</span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            {connected
              ? connection.lastSyncAt
                ? `Letzter Import: ${formatWhen(connection.lastSyncAt)}`
                : "Starte jetzt den ersten Export am iPhone."
              : "Schritte, Puls und Schlaf automatisch übernehmen."}
          </p>
        </div>
      </div>

      {connected && connection.lastErrorCode ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {ERROR_HELP[connection.lastErrorCode] ?? status.action}
        </p>
      ) : null}

      {!connected ? (
        <Button type="button" className="mt-4 h-12 w-full rounded-xl" disabled={!loaded} onClick={() => openWizard(0)}>
          <Plus className="mr-1.5 h-5 w-5" />
          Smartwatch hinzufügen
        </Button>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button type="button" className="h-11 rounded-xl" onClick={() => openWizard(3)}>
            Verbindung testen
          </Button>
          <Button type="button" variant="secondary" className="h-11 rounded-xl" onClick={() => openWizard(1)}>
            Einstellungen
          </Button>
          <Button type="button" variant="ghost" className="h-11 rounded-xl" disabled={busy} onClick={() => void disconnect()}>
            <Unlink className="mr-1.5 h-4 w-4" />
            Trennen
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11 rounded-xl text-red-600 dark:text-red-400"
            disabled={busy}
            onClick={() => void deleteData()}
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Daten löschen
          </Button>
        </div>
      )}

      {open
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Smartwatch einrichten"
              className="fixed inset-0 z-[90] flex flex-col bg-[#f4f7fa] dark:bg-zinc-950"
            >
              <header className="flex items-center gap-2 border-b border-zinc-200 bg-white px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] dark:border-white/10 dark:bg-zinc-950">
                <button
                  type="button"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 dark:text-zinc-200"
                  aria-label={step === 0 ? "Schließen" : "Zurück"}
                  onClick={() => (step === 0 ? setOpen(false) : setStep(step - 1))}
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <div className="min-w-0 flex-1 text-center">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">Smartwatch einrichten</p>
                  <p className="text-xs text-zinc-500">Schritt {step + 1} von 4</p>
                </div>
                <button
                  type="button"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500"
                  aria-label="Schließen"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-5 w-5" />
                </button>
              </header>
              <div className="h-1 bg-zinc-200 dark:bg-zinc-800">
                <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(step + 1) * 25}%` }} />
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-5">
                <div className="mx-auto max-w-lg space-y-4">
                  {step === 0 ? (
                    <>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Welche Uhr hast du?</h3>
                      <div className="space-y-2" role="radiogroup" aria-label="Gerät">
                        {DEVICES.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={device === item.id}
                            onClick={() => setDevice(item.id)}
                            className={cn(
                              "flex min-h-16 w-full items-center gap-3 rounded-2xl border bg-white px-4 text-left dark:bg-zinc-900",
                              device === item.id ? "border-accent ring-1 ring-accent" : "border-zinc-200 dark:border-white/10"
                            )}
                          >
                            <Watch className={cn("h-5 w-5 shrink-0", device === item.id ? "text-accent" : "text-zinc-400")} />
                            <span>
                              <span className="block font-semibold text-zinc-900 dark:text-white">{item.title}</span>
                              <span className="block text-sm text-zinc-500">{item.text}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="text-sm leading-relaxed text-zinc-500">
                        Du brauchst ein iPhone und die App Health Auto Export. Automatische Exporte können dort
                        kostenpflichtig sein. Android-Telefone werden noch nicht unterstützt.
                      </p>
                    </>
                  ) : null}

                  {step === 1 ? (
                    <>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Welche Daten darf NEXFORM speichern?</h3>
                      <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-zinc-900">
                        {CONSENT_CATEGORIES.map((category) => (
                          <label key={category} className="flex min-h-14 items-center gap-3 px-4 py-2">
                            <input
                              type="checkbox"
                              className="h-5 w-5 accent-[var(--accent)]"
                              checked={categories.includes(category)}
                              onChange={(event) =>
                                setCategories((current) =>
                                  event.target.checked
                                    ? [...current, category]
                                    : current.filter((item) => item !== category)
                                )
                              }
                            />
                            <span>
                              <span className="block font-medium text-zinc-900 dark:text-white">
                                {CATEGORY_LABELS[category].title}
                              </span>
                              <span className="block text-sm text-zinc-500">{CATEGORY_LABELS[category].text}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                      <label className="flex min-h-14 items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-2 dark:border-white/10 dark:bg-zinc-900">
                        <input
                          type="checkbox"
                          className="h-5 w-5 accent-[var(--accent)]"
                          checked={allowCoach}
                          onChange={(event) => setAllowCoach(event.target.checked)}
                        />
                        <span>
                          <span className="block font-medium text-zinc-900 dark:text-white">Coach darf diese Daten nutzen</span>
                          <span className="block text-sm text-zinc-500">Freiwillig und jederzeit widerrufbar</span>
                        </span>
                      </label>
                      <p className="flex gap-2 text-sm text-zinc-500">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        Nur du siehst diese Werte. Trennen und Löschen geht jederzeit.
                      </p>
                    </>
                  ) : null}

                  {step === 2 ? (
                    <>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-white">iPhone verbinden</h3>
                      <ol className="space-y-4 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                        <li>
                          <strong className="text-zinc-900 dark:text-white">1. {selectedDevice.title}.</strong> {selectedDevice.prepare}
                        </li>
                        <li>
                          <strong className="text-zinc-900 dark:text-white">2. App öffnen.</strong> Installiere Health Auto Export,
                          erlaube den Zugriff auf Apple Health und tippe auf Export → Automated → New Automation → REST API.
                        </li>
                        <li className="space-y-2">
                          <p>
                            <strong className="text-zinc-900 dark:text-white">3. Adresse einfügen.</strong> Feld URL:
                          </p>
                          <CopyRow label="URL" value={importUrl} />
                          {insecure ? (
                            <p className="text-sm text-amber-700 dark:text-amber-300">
                              Diese Adresse ist nur lokal erreichbar. Das iPhone braucht die veröffentlichte HTTPS-Adresse.
                            </p>
                          ) : null}
                        </li>
                        <li className="space-y-2">
                          <p>
                            <strong className="text-zinc-900 dark:text-white">4. Schlüssel einfügen.</strong> Unter HTTP Headers:
                          </p>
                          <CopyRow label="Key" value="Authorization" />
                          {token ? (
                            <>
                              <CopyRow label="Value" value={`Bearer ${token}`} />
                              <p className="text-sm text-zinc-500">
                                Der Schlüssel wird nur jetzt angezeigt. Bei Verlust erstellst du einfach einen neuen.
                              </p>
                            </>
                          ) : (
                            <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-zinc-900">
                              <p>Dein bisheriger Schlüssel gilt weiter und wird nicht erneut angezeigt.</p>
                              <Button type="button" variant="secondary" className="mt-2 h-11" disabled={busy} onClick={() => void renewToken()}>
                                Neuen Schlüssel erstellen
                              </Button>
                            </div>
                          )}
                        </li>
                        <li>
                          <strong className="text-zinc-900 dark:text-white">5. Einstellungen.</strong> Data Type: Health Metrics. Format:
                          JSON, Export Version 2. Summarize Data: ein. Time Grouping: Day. Danach speichern.
                        </li>
                      </ol>
                    </>
                  ) : null}

                  {step === 3 ? (
                    <>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Verbindung testen</h3>
                      <p className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                        Tippe in Health Auto Export auf <strong>Run Now</strong>. Das iPhone muss dabei entsperrt sein. Diese Seite
                        aktualisiert sich selbst.
                      </p>
                      <div
                        aria-live="polite"
                        className={cn(
                          "rounded-2xl border p-5 text-center",
                          received
                            ? "border-emerald-500/30 bg-emerald-500/10"
                            : freshImport
                              ? "border-red-500/30 bg-red-500/10"
                              : "border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-900"
                        )}
                      >
                        {received && freshImport ? (
                          <>
                            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
                            <p className="mt-2 text-lg font-bold text-zinc-900 dark:text-white">Verbunden</p>
                            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
                              {freshImport.createdCount} neu, {freshImport.updatedCount} aktualisiert, {freshImport.duplicateCount} bereits
                              vorhanden
                              {freshImport.invalidCount > 0 ? `, ${freshImport.invalidCount} nicht übernommen` : ""}
                            </p>
                          </>
                        ) : freshImport ? (
                          <>
                            <AlertCircle className="mx-auto h-10 w-10 text-red-600 dark:text-red-400" />
                            <p className="mt-2 font-bold text-zinc-900 dark:text-white">Export angekommen, aber nicht gespeichert</p>
                            <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                              {ERROR_HELP[freshImport.errorCode ?? ""] ?? "Starte den Export am iPhone noch einmal."}
                            </p>
                          </>
                        ) : (
                          <>
                            <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent" />
                            <p className="mt-2 font-semibold text-zinc-900 dark:text-white">Wartet auf Daten</p>
                            <p className="mt-1 text-sm text-zinc-500">
                              Letzter erfolgreicher Import: {formatWhen(connection?.lastSyncAt ?? null)}
                            </p>
                          </>
                        )}
                      </div>
                      {!received ? (
                        <details className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-zinc-900">
                          <summary className="min-h-8 cursor-pointer font-medium text-zinc-900 dark:text-white">Es kommt nichts an?</summary>
                          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-zinc-600 dark:text-zinc-400">
                            <li>401 im Activity Log der App: Schlüssel neu kopieren. Vor dem Schlüssel muss „Bearer “ stehen.</li>
                            <li>Keine Verbindung: URL vollständig mit https:// einfügen.</li>
                            <li>Automatische Exporte kommen verspätet, wenn das iPhone gesperrt ist oder im Stromsparmodus läuft.</li>
                          </ul>
                        </details>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>

              <footer className="border-t border-zinc-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-white/10 dark:bg-zinc-950">
                <div className="mx-auto max-w-lg">
                  {step === 0 ? (
                    <Button type="button" className="h-12 w-full rounded-xl" onClick={() => setStep(1)}>
                      Weiter
                    </Button>
                  ) : step === 1 ? (
                    <Button
                      type="button"
                      className="h-12 w-full rounded-xl"
                      disabled={busy || categories.length === 0}
                      onClick={() => void saveConsentAndToken()}
                    >
                      {busy ? "Wird vorbereitet …" : categories.length ? "Zustimmen und weiter" : "Mindestens eine Kategorie wählen"}
                    </Button>
                  ) : step === 2 ? (
                    <Button
                      type="button"
                      className="h-12 w-full rounded-xl"
                      onClick={() => {
                        testStartedAt.current = Date.now() - 60_000;
                        setStep(3);
                      }}
                    >
                      Eingerichtet, jetzt testen
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="h-12 w-full rounded-xl"
                      variant={received ? "default" : "secondary"}
                      onClick={() => setOpen(false)}
                    >
                      {received ? "Fertig" : "Später testen"}
                    </Button>
                  )}
                </div>
              </footer>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
