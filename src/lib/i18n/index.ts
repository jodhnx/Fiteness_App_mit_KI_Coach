import type { AppLocale } from "@/lib/units";
import { translate, type MessageKey } from "@/lib/i18n/messages";

export const LOCALE_STORAGE_KEY = "nexform-locale";
export const UNITS_STORAGE_KEY = "nexform-units";

export function normalizeLocale(value: unknown): AppLocale {
  return value === "en" ? "en" : "de";
}

export function t(locale: AppLocale, key: MessageKey): string {
  return translate(locale, key);
}

export function dateLocale(locale: AppLocale): string {
  return locale === "en" ? "en-US" : "de-DE";
}
