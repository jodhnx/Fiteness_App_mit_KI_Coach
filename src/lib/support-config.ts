import type { SupportCategory } from "@prisma/client";

export const SUPPORT_CATEGORIES: {
  value: SupportCategory;
  label: string;
}[] = [
  { value: "PROBLEM", label: "Problem melden" },
  { value: "IMPROVEMENT", label: "Verbesserung vorschlagen" },
  { value: "OTHER", label: "Frage stellen / Kontakt" },
  { value: "FEATURE", label: "Feature-Wunsch" },
  { value: "BUG", label: "Fehler melden" },
  { value: "ACCOUNT", label: "Account Problem" },
];

export const SUPPORT_QUICK_TOPICS: {
  title: string;
  description: string;
  category: SupportCategory;
}[] = [
  {
    title: "Problem melden",
    description: "Etwas funktioniert nicht wie erwartet",
    category: "PROBLEM",
  },
  {
    title: "Verbesserung vorschlagen",
    description: "Ideen zur App-Optimierung",
    category: "IMPROVEMENT",
  },
  {
    title: "Frage stellen",
    description: "Allgemeine Fragen an unser Team",
    category: "OTHER",
  },
  {
    title: "Kontakt aufnehmen",
    description: "Direkt mit dem Support sprechen",
    category: "OTHER",
  },
];

export function supportCategoryLabel(category: SupportCategory): string {
  return SUPPORT_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

export const SUPPORT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Offen",
  IN_PROGRESS: "In Bearbeitung",
  RESOLVED: "Erledigt",
};

export function getAppName() {
  return process.env.APP_NAME?.trim() || "NEXFORM";
}

export const DEFAULT_SUPPORT_EMAIL = "streitriegl.benjamin@gmail.com";

export function getSupportEmail() {
  return process.env.SUPPORT_EMAIL?.trim() || DEFAULT_SUPPORT_EMAIL;
}

export const SUPPORT_EMAIL_STATUS_LABELS: Record<string, string> = {
  SAVED: "Gespeichert",
  EMAIL_SENT: "Email versendet",
  EMAIL_FAILED: "Email fehlgeschlagen",
};

export function supportEmailStatusLabel(status: string): string {
  return SUPPORT_EMAIL_STATUS_LABELS[status] ?? status;
}

export function getSupportEnvIssues(): string[] {
  const issues: string[] = [];
  if (!process.env.SUPPORT_EMAIL?.trim()) {
    issues.push("SUPPORT_EMAIL fehlt — Fallback streitriegl.benjamin@gmail.com aktiv");
  }
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSmtp = Boolean(process.env.SMTP_HOST?.trim());
  if (!hasResend && !hasSmtp) {
    issues.push("RESEND_API_KEY oder SMTP_HOST fehlt");
  }
  return issues;
}

export function getSupportEnvIssueMessage(): string | null {
  const issues = getSupportEnvIssues();
  if (issues.length === 0) return null;
  return `E-Mail-Konfiguration unvollständig: ${issues.join(", ")}.`;
}

export function getSupportEnvStatus() {
  return {
    supportEmail: Boolean(getSupportEmail()),
    resendKey: Boolean(process.env.RESEND_API_KEY?.trim()),
    smtpHost: Boolean(process.env.SMTP_HOST?.trim()),
    emailFrom: Boolean(process.env.EMAIL_FROM?.trim()),
    appName: getAppName(),
    ready: getSupportEnvIssues().length === 0,
  };
}
