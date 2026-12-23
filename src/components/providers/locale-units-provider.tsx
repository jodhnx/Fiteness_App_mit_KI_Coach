"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getCacheOwner } from "@/lib/client-cache";
import { LOCALE_STORAGE_KEY, UNITS_STORAGE_KEY, normalizeLocale, t } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";
import {
  METRIC_UNITS,
  normalizeUnitPreferences,
  type AppLocale,
  type UnitPreferences,
} from "@/lib/units";

type LocaleUnitsContextValue = {
  locale: AppLocale;
  units: UnitPreferences;
  setLocale: (locale: AppLocale) => void;
  setUnits: (units: UnitPreferences) => void;
  t: (key: MessageKey) => string;
  ready: boolean;
};

const LocaleUnitsContext = createContext<LocaleUnitsContextValue | null>(null);

function storageKey(base: string): string {
  const owner = getCacheOwner();
  return owner ? `${base}:${owner}` : base;
}

function readStoredLocale(): AppLocale {
  try {
    return normalizeLocale(localStorage.getItem(storageKey(LOCALE_STORAGE_KEY)));
  } catch {
    return "de";
  }
}

function readStoredUnits(): UnitPreferences {
  try {
    const raw = localStorage.getItem(storageKey(UNITS_STORAGE_KEY));
    return raw ? normalizeUnitPreferences(JSON.parse(raw)) : { ...METRIC_UNITS };
  } catch {
    return { ...METRIC_UNITS };
  }
}

export function LocaleUnitsProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>("de");
  const [units, setUnitsState] = useState<UnitPreferences>({ ...METRIC_UNITS });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocaleState(readStoredLocale());
    setUnitsState(readStoredUnits());
    let cancelled = false;
    fetch("/api/user/preferences", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (data.locale) setLocaleState(normalizeLocale(data.locale));
        if (data.unitPrefs) setUnitsState(normalizeUnitPreferences(data.unitPrefs));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const persist = useCallback((next: { locale?: AppLocale; unitPrefs?: UnitPreferences }) => {
    try {
      if (next.locale) localStorage.setItem(storageKey(LOCALE_STORAGE_KEY), next.locale);
      if (next.unitPrefs) {
        localStorage.setItem(storageKey(UNITS_STORAGE_KEY), JSON.stringify(next.unitPrefs));
      }
    } catch {
      /* ignore */
    }
    fetch("/api/user/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(next),
    }).catch(() => undefined);
  }, []);

  const setLocale = useCallback(
    (next: AppLocale) => {
      setLocaleState(next);
      persist({ locale: next });
    },
    [persist]
  );

  const setUnits = useCallback(
    (next: UnitPreferences) => {
      const normalized = normalizeUnitPreferences(next);
      setUnitsState(normalized);
      persist({ unitPrefs: normalized });
    },
    [persist]
  );

  const value = useMemo(
    () => ({
      locale,
      units,
      setLocale,
      setUnits,
      t: (key: MessageKey) => t(locale, key),
      ready,
    }),
    [locale, units, setLocale, setUnits, ready]
  );

  return <LocaleUnitsContext.Provider value={value}>{children}</LocaleUnitsContext.Provider>;
}

export function useLocaleUnits() {
  const ctx = useContext(LocaleUnitsContext);
  if (!ctx) {
    return {
      locale: "de" as AppLocale,
      units: METRIC_UNITS,
      setLocale: () => undefined,
      setUnits: () => undefined,
      t: (key: MessageKey) => t("de", key),
      ready: false,
    };
  }
  return ctx;
}
