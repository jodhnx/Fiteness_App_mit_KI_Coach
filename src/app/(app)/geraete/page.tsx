"use client";

import { memo, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { SmartwatchSetup } from "@/components/health/smartwatch-setup";
import { PremiumCard } from "@/components/ui/premium-card";
import { Button } from "@/components/ui/button";
import {
  Watch,
  RefreshCw,
  Link2,
  Unlink,
  Shield,
  CheckCircle2,
  AlertCircle,
  Battery,
  BatteryLow,
  Clock,
  Smartphone,
  ChevronLeft,
  Footprints,
  Moon,
  Heart,
  Flame,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ProviderMeta } from "@/lib/health/types";
import { HEALTH_CATEGORY_LABELS, type HealthMetricCategory } from "@/lib/health/types";
import type { ExtendedHealthDashboard } from "@/lib/health/health-dashboard";
import { PhoneSensorPanel } from "@/components/health/phone-sensor-panel";
import { PageIntro } from "@/components/guide/page-intro";
import { getCached, setCached, invalidateCache } from "@/lib/client-cache";
import { WEARABLE_REFRESH_EVENT } from "@/lib/wearables/day-client";
import { WearableSeriesChart } from "@/components/progress/wearable-series-chart";
import type { WearableMetric } from "@/lib/wearables/constants";

type ProviderAvailability = ProviderMeta & {
  connectable?: boolean;
  availabilityNote?: string;
  mode?: "oauth" | "native_bridge" | "unavailable";
};

type Connection = {
  provider: string;
  isActive: boolean;
  lastSyncAt: string | null;
  lastSyncError: string | null;
  connectedAt?: string | null;
  deviceName?: string;
  manufacturer?: string;
  batteryLevel?: number | null;
  syncStatus?: string;
};

type Prefs = Record<HealthMetricCategory, boolean>;

const WEARABLES_CACHE = "wearables-list";
const HEALTH_CACHE = "health-dashboard";

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatSleep(h: number | null | undefined) {
  if (h == null || !Number.isFinite(h)) return null;
  const hours = Math.floor(h);
  const mins = Math.round((h - hours) * 60);
  return `${hours} h ${String(mins).padStart(2, "0")} min`;
}

function syncLabel(status?: string, error?: string | null) {
  if (error && status !== "pending_companion") return "Fehler";
  switch (status) {
    case "oauth_pending":
      return "OAuth ausstehend";
    case "pending_companion":
      return "Companion erforderlich";
    case "native_bridge":
      return "Companion ausstehend";
    case "disconnected":
      return "Nicht verbunden";
    case "error":
      return "Fehler";
    default:
      return "Verbunden";
  }
}

function MetricTile({
  label,
  value,
  icon: Icon,
  onClick,
}: {
  label: string;
  value: string;
  icon: typeof Footprints;
  onClick?: () => void;
}) {
  const unavailable = value === "Nicht verfügbar";
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl border border-zinc-200 bg-white px-3 py-3 text-left dark:border-white/[0.06] dark:bg-white/[0.02] min-h-[72px]"
    >
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p
        className={cn(
          "mt-1.5 text-[15px] font-bold tabular-nums leading-snug",
          unavailable ? "text-zinc-500" : "text-zinc-900 dark:text-white"
        )}
      >
        {value}
      </p>
    </button>
  );
}

export default function GeraetePage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-4 max-w-lg py-4">
          <div className="h-8 w-48 bg-zinc-200 dark:bg-zinc-800 rounded" />
          <div className="h-32 bg-zinc-200 dark:bg-zinc-800/80 rounded-2xl" />
          <div className="h-24 bg-zinc-200 dark:bg-zinc-800/60 rounded-2xl" />
        </div>
      }
    >
      <GeraetePageInner />
    </Suspense>
  );
}

function GeraetePageInner() {
  const searchParams = useSearchParams();
  const cachedWearables = getCached<{
    providers?: ProviderAvailability[];
    connections?: Connection[];
    preferences?: Partial<Prefs>;
  }>(WEARABLES_CACHE, { allowStale: true });
  const cachedHealth = getCached<ExtendedHealthDashboard>(HEALTH_CACHE, {
    allowStale: true,
  });

  const [providers, setProviders] = useState<ProviderAvailability[]>(
    () => cachedWearables?.providers ?? []
  );
  const [connections, setConnections] = useState<Connection[]>(
    () => cachedWearables?.connections ?? []
  );
  const [prefs, setPrefs] = useState<Partial<Prefs>>(
    () => cachedWearables?.preferences ?? {}
  );
  const [health, setHealth] = useState<ExtendedHealthDashboard | null>(
    () => cachedHealth
  );
  const [syncing, setSyncing] = useState<string | null>(null);
  const [openMetric, setOpenMetric] = useState<WearableMetric | null>(null);

  const loadWearables = useCallback(async () => {
    const res = await fetch("/api/wearables", { credentials: "include" });
    const data = await res.json();
    setProviders(data.providers ?? []);
    setConnections(data.connections ?? []);
    if (data.preferences) setPrefs(data.preferences);
    setCached(
      WEARABLES_CACHE,
      {
        providers: data.providers ?? [],
        connections: data.connections ?? [],
        preferences: data.preferences ?? {},
      },
      120_000
    );
  }, []);

  const loadHealth = useCallback(async () => {
    const res = await fetch("/api/health/dashboard", { credentials: "include" });
    if (!res.ok) return;
    const data = (await res.json()) as ExtendedHealthDashboard;
    setHealth(data);
    setCached(HEALTH_CACHE, data, 120_000);
  }, []);

  useEffect(() => {
    void loadWearables();
    void loadHealth();
    const refresh = () => {
      invalidateCache(WEARABLES_CACHE);
      invalidateCache(HEALTH_CACHE);
      void loadWearables();
      void loadHealth();
    };
    window.addEventListener(WEARABLE_REFRESH_EVENT, refresh);
    return () => window.removeEventListener(WEARABLE_REFRESH_EVENT, refresh);
  }, [loadWearables, loadHealth]);

  useEffect(() => {
    const connected = searchParams.get("connected");
    const error = searchParams.get("error");
    if (connected) toast.success(`${connected.replace(/_/g, " ")} verbunden`);
    if (error) toast.error("Verbindung fehlgeschlagen");
  }, [searchParams]);

  const activeConnections = useMemo(
    () =>
      connections.filter(
        (c) => c.isActive && c.syncStatus === "connected"
      ),
    [connections]
  );
  const hasWearable =
    activeConnections.length > 0 ||
    Boolean(health?.diagnostics?.connected) ||
    connections.some(
      (c) => c.provider === "HEALTH_AUTO_EXPORT" && (c.isActive || c.syncStatus === "connected")
    );

  const lastSync = activeConnections
    .map((c) => c.lastSyncAt)
    .filter(Boolean)
    .sort()
    .pop();

  const statusLabel = hasWearable
    ? activeConnections
        .map((c) => c.deviceName ?? c.provider.replace(/_/g, " "))
        .join(", ") + " verbunden"
    : "Keine Geräte verbunden";

  async function connect(providerId: string) {
    const meta = providers.find((p) => p.id === providerId);
    if (meta && meta.connectable === false) {
      toast.error(meta.availabilityNote ?? "Integration nicht verfügbar");
      return;
    }
    const res = await fetch("/api/wearables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: providerId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data?.error ?? "Verbindung fehlgeschlagen");
      return;
    }
    if (data.oauthUrl) {
      window.location.href = data.oauthUrl;
      return;
    }
    toast.success(
      data.pendingCompanion || data.nativeBridge
        ? "Schnittstelle eingerichtet — Companion-App nötig für echte Health-Daten"
        : "Gerät verbunden"
    );
    void loadWearables();
  }

  async function disconnect(providerId: string) {
    const res = await fetch("/api/wearables/disconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: providerId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data?.error ?? "Trennen fehlgeschlagen");
      return;
    }
    toast.success("Gerät getrennt");
    void loadWearables();
    void loadHealth();
  }

  async function syncOne(providerId?: string) {
    setSyncing(providerId ?? "all");
    try {
      invalidateCache(WEARABLES_CACHE);
      invalidateCache(HEALTH_CACHE);
      await Promise.all([loadWearables(), loadHealth()]);
      window.dispatchEvent(new Event(WEARABLE_REFRESH_EVENT));
      toast.success("Empfangene Gesundheitsdaten aktualisiert");
    } catch {
      toast.error("Aktualisierung fehlgeschlagen");
    } finally {
      setSyncing(null);
    }
  }

  async function togglePref(key: HealthMetricCategory, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    await fetch("/api/health/sync-preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: { [key]: value } }),
    });
  }

  const t = health?.today;
  const metrics = [
    {
      label: "Schritte",
      value:
        t && t.steps > 0
          ? t.steps.toLocaleString("de-DE")
          : "Nicht verfügbar",
      icon: Footprints,
      metric: "STEPS" as WearableMetric,
    },
    {
      label: "Schlaf",
      value: formatSleep(t?.sleepHours) ?? "Nicht verfügbar",
      icon: Moon,
      metric: "SLEEP_DURATION" as WearableMetric,
    },
    {
      label: "Ruhepuls",
      value:
        t?.restingHeartRate != null
          ? `${t.restingHeartRate} bpm`
          : "Nicht verfügbar",
      icon: Heart,
      metric: "RESTING_HEART_RATE" as WearableMetric,
    },
    {
      label: "Aktivität",
      value:
        health?.diagnostics?.receivedTypes.includes("ACTIVE_ENERGY") ||
        (t && (t.activeCalories != null || t.caloriesBurned > 0))
          ? `${Math.round(t?.activeCalories ?? t?.caloriesBurned ?? 0).toLocaleString("de-DE")} kcal`
          : "Nicht verfügbar",
      icon: Flame,
      metric: "ACTIVE_ENERGY" as WearableMetric,
    },
    {
      label: "Regeneration",
      value:
        t?.recoveryScore != null
          ? `${Math.round(t.recoveryScore)} %`
          : "Nicht verfügbar",
      icon: Activity,
      metric: "SLEEP_DURATION" as WearableMetric,
    },
    {
      label: "Trainingszeit",
      value:
        health?.diagnostics?.receivedTypes.includes("EXERCISE_DURATION") || (t && t.activeMinutes > 0)
          ? `${t?.activeMinutes ?? 0} min`
          : "Nicht verfügbar",
      icon: Clock,
      metric: "EXERCISE_DURATION" as WearableMetric,
    },
    {
      label: "HRV",
      value: t?.hrvSdnn != null ? `${Math.round(t.hrvSdnn)} ms` : t?.hrvRmssd != null ? `${Math.round(t.hrvRmssd)} ms` : "Nicht verfügbar",
      icon: Heart,
      metric: (t?.hrvSdnn != null ? "HRV_SDNN" : "HRV_RMSSD") as WearableMetric,
    },
    {
      label: "SpO₂",
      value: t?.bloodOxygen != null ? `${t.bloodOxygen} %` : "Nicht verfügbar",
      icon: Activity,
      metric: "BLOOD_OXYGEN" as WearableMetric,
    },
    {
      label: "Distanz",
      value: t && t.distanceM > 0 ? `${(t.distanceM / 1000).toFixed(2)} km` : "Nicht verfügbar",
      icon: Footprints,
      metric: "DISTANCE" as WearableMetric,
    },
    {
      label: "Gewicht",
      value: t?.weightKg != null ? `${t.weightKg} kg` : "Nicht verfügbar",
      icon: Activity,
      metric: "BODY_WEIGHT" as WearableMetric,
    },
  ];

  return (
    <PageShell
      title="Gesundheit"
      subtitle="Geräte, Sync & Tageswerte"
      maxWidth="2xl"
      className="pb-28 space-y-4"
      bottomNav={false}
      action={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void syncOne()}
          disabled={syncing !== null || !hasWearable}
        >
          <RefreshCw className={cn("h-4 w-4 mr-1", syncing === "all" && "animate-spin")} />
          Aktualisieren
        </Button>
      }
    >
      <Link
        href={searchParams.get("from") === "settings" ? "/settings" : "/more"}
        prefetch
        className="inline-flex items-center gap-1 text-sm font-medium text-accent active:opacity-80 -mt-2 -ml-1 py-1 w-fit"
      >
        <ChevronLeft className="h-5 w-5" />
        {searchParams.get("from") === "settings" ? "Einstellungen" : "Mehr"}
      </Link>

      <PageIntro pageId="geraete" />

      <SmartwatchSetup />

      {hasWearable ? (
        <p className="px-0.5 text-xs text-zinc-500">
          {statusLabel}
          {lastSync ? ` · ${formatDate(lastSync)}` : ""}
        </p>
      ) : null}

      <section className="space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500 px-0.5">
          Heute
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {metrics.map((m) => (
            <MetricTile key={m.label} {...m} onClick={() => setOpenMetric(m.metric)} />
          ))}
        </div>
        {openMetric ? (
          <WearableSeriesChart
            metric={openMetric}
            title="Verlauf"
            color="#6366f1"
            emptyLabel="Keine importierten Werte in diesem Zeitraum."
          />
        ) : null}
      </section>

      {health?.diagnostics ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-300 space-y-1">
          <p className="font-semibold uppercase tracking-wide text-zinc-500">Importdiagnose</p>
          <p>Letzte Synchronisierung: {formatDate(health.diagnostics.lastSyncAt)}</p>
          <p>Messwerttypen: {health.diagnostics.receivedTypes.join(", ") || "keine"}</p>
          <p>Gespeicherte Messwerte: {health.diagnostics.storedCount}</p>
          <p>
            Nicht übernommen: {health.diagnostics.skipped?.invalid ?? 0}
            {health.diagnostics.skipped?.reason ? ` · ${health.diagnostics.skipped.reason}` : ""}
          </p>
          <p>Datenquelle: {health.diagnostics.source ?? "—"}</p>
          <p>Letzter Messwert: {formatDate(health.diagnostics.lastMeasurementAt)}</p>
        </section>
      ) : null}

      {activeConnections.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-[0.15em] px-0.5">
            Verbundene Geräte
          </h2>
          {activeConnections.map((conn) => {
            const meta = providers.find((p) => p.id === conn.provider);
            return (
              <ConnectedDeviceCard
                key={conn.provider}
                connection={conn}
                color={meta?.color ?? "text-accent"}
                syncing={syncing === conn.provider}
                onSync={() => void syncOne(conn.provider)}
                onDisconnect={() => void disconnect(conn.provider)}
              />
            );
          })}
        </section>
      )}

      <section className="space-y-2">
        {!hasWearable && (
          <div className="flex items-center gap-2 text-xs text-accent px-0.5">
            <Smartphone className="h-3.5 w-3.5" />
            Keine Smartwatch — Smartphone-Sensoren nutzen
          </div>
        )}
        <PhoneSensorPanel hasWearable={hasWearable} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-[0.15em] px-0.5">
          Weitere Anbieter
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {providers.map((p) => {
            const conn = connections.find((c) => c.provider === p.id && c.isActive);
            return (
              <ProviderCard
                key={p.id}
                provider={p}
                connected={!!conn}
                lastSyncAt={conn?.lastSyncAt ?? null}
                lastSyncError={conn?.lastSyncError ?? null}
                onConnect={() => void connect(p.id)}
                onDisconnect={() => void disconnect(p.id)}
              />
            );
          })}
        </div>
      </section>

      <PremiumCard>
        <div className="flex items-center gap-2 mb-4">
          <Shield className="h-5 w-5 text-accent" />
          <h2 className="font-semibold text-zinc-900 dark:text-white">Datenschutz — Was synchronisieren?</h2>
        </div>
        <div className="space-y-2">
          {(Object.keys(HEALTH_CATEGORY_LABELS) as HealthMetricCategory[]).map((key) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 py-2 border-b border-zinc-100 dark:border-white/5 last:border-0 min-h-[44px]"
            >
              <span className="text-sm text-zinc-800 dark:text-zinc-300">{HEALTH_CATEGORY_LABELS[key]}</span>
              <input
                type="checkbox"
                checked={prefs[key] !== false}
                onChange={(e) => void togglePref(key, e.target.checked)}
                className="h-5 w-5 rounded accent-[var(--accent)]"
              />
            </label>
          ))}
        </div>
      </PremiumCard>
    </PageShell>
  );
}

const ConnectedDeviceCard = memo(function ConnectedDeviceCard({
  connection,
  color,
  syncing,
  onSync,
  onDisconnect,
}: {
  connection: Connection;
  color: string;
  syncing: boolean;
  onSync: () => void;
  onDisconnect: () => void;
}) {
  const BatteryIcon =
    connection.batteryLevel != null && connection.batteryLevel < 20
      ? BatteryLow
      : Battery;

  return (
    <PremiumCard className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Watch className={cn("h-5 w-5 shrink-0", color)} />
            <h3 className="font-semibold text-zinc-900 truncate dark:text-white">
              {connection.deviceName ?? connection.provider}
            </h3>
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            {connection.manufacturer ?? "—"}
          </p>
        </div>
        <span
          className={cn(
            "text-[10px] font-medium px-2 py-1 rounded-full shrink-0",
            connection.lastSyncError
              ? "bg-amber-500/15 text-amber-300"
              : "bg-emerald-500/15 text-emerald-300"
          )}
        >
          {syncLabel(connection.syncStatus, connection.lastSyncError)}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-zinc-600 flex items-center gap-1">
            <Clock className="h-3 w-3" /> Letzte Sync
          </dt>
          <dd className="text-zinc-800 mt-0.5 dark:text-zinc-300">{formatDate(connection.lastSyncAt)}</dd>
        </div>
        <div>
          <dt className="text-zinc-600">Verbunden seit</dt>
          <dd className="text-zinc-800 mt-0.5 dark:text-zinc-300">{formatDate(connection.connectedAt)}</dd>
        </div>
        {connection.batteryLevel != null && (
          <div className="col-span-2">
            <dt className="text-zinc-600 flex items-center gap-1">
              <BatteryIcon className="h-3 w-3" /> Akkustand
            </dt>
            <dd className="text-zinc-800 mt-0.5 dark:text-zinc-300">{connection.batteryLevel}%</dd>
          </div>
        )}
      </dl>

      {connection.lastSyncError && (
        <p className="text-xs text-amber-400 flex items-start gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          {connection.lastSyncError}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          variant="premium"
          size="sm"
          className="flex-1"
          disabled={syncing}
          onClick={onSync}
        >
          <RefreshCw className={cn("h-4 w-4 mr-1", syncing && "animate-spin")} />
          Synchronisieren
        </Button>
        <Button variant="secondary" size="sm" onClick={onDisconnect}>
          <Unlink className="h-4 w-4 mr-1" />
          Entfernen
        </Button>
      </div>
    </PremiumCard>
  );
});

const ProviderCard = memo(function ProviderCard({
  provider,
  connected,
  lastSyncAt,
  lastSyncError,
  onConnect,
  onDisconnect,
}: {
  provider: ProviderAvailability;
  connected: boolean;
  lastSyncAt: string | null;
  lastSyncError: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const unavailable = provider.connectable === false;

  return (
    <PremiumCard className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Watch className={cn("h-5 w-5", provider.color)} />
            <h3 className={cn("font-semibold", provider.color)}>{provider.name}</h3>
          </div>
          <p className="text-[10px] text-zinc-600 mt-0.5">{provider.manufacturer}</p>
          <p className="text-xs text-zinc-500 mt-1">{provider.description}</p>
          <p className="text-[10px] text-zinc-500 mt-1.5 leading-snug">
            {provider.availabilityNote ?? provider.apiNote}
          </p>
        </div>
        {connected ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
        ) : unavailable ? (
          <AlertCircle className="h-5 w-5 text-zinc-600 shrink-0" />
        ) : null}
      </div>

      {lastSyncError && (
        <p className="text-xs text-amber-400 flex items-center gap-1">
          <AlertCircle className="h-3.5 w-3.5" />
          {lastSyncError}
        </p>
      )}

      {lastSyncAt && (
        <p className="text-[10px] text-zinc-600">Sync: {formatDate(lastSyncAt)}</p>
      )}

      <Button
        variant={connected ? "secondary" : unavailable ? "outline" : "premium"}
        className="w-full mt-auto"
        disabled={unavailable && !connected}
        onClick={connected ? onDisconnect : onConnect}
      >
        {connected ? (
          <>
            <Unlink className="h-4 w-4 mr-1" /> Trennen
          </>
        ) : unavailable ? (
          "Nicht verfügbar"
        ) : (
          <>
            <Link2 className="h-4 w-4 mr-1" /> Verbinden
          </>
        )}
      </Button>
    </PremiumCard>
  );
});
