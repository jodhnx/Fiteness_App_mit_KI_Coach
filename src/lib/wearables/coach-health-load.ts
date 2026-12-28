import { prisma } from "@/lib/prisma";
import { summarizeSummableDay } from "@/lib/wearables/aggregation";
import {
  assertWearableConsent,
  ConsentDeniedError,
  type ConsentCategory,
} from "@/lib/wearables/consent";
import { consentStateFromRow } from "@/lib/wearables/consent-store";
import { listDayReadingsForUser, listSleepSessionsForUser } from "@/lib/wearables/repository";
import { formatCoachHealthSummary, type CoachHealthLine } from "@/lib/wearables/coach-health";
import { inferSleepKind, summarizeSleepNights } from "@/lib/wearables/sleep-summary";

function allows(
  row: {
    status: "NOT_CONFIGURED" | "PENDING" | "CONNECTED" | "SYNCING" | "ERROR" | "DISCONNECTED";
    healthConsentAt: Date | null;
    healthRevokedAt: Date | null;
    coachConsentAt: Date | null;
    coachRevokedAt: Date | null;
    grantedCategories: string | null;
  },
  category: ConsentCategory
) {
  try {
    assertWearableConsent(consentStateFromRow(row), "coach", category);
    return true;
  } catch (error) {
    if (error instanceof ConsentDeniedError) return false;
    throw error;
  }
}

/** Consent-checked summary for the local coach. Nothing here is sent to an external model. */
export async function loadInternalCoachHealth(userId: string) {
  const connections = await prisma.wearableConnection.findMany({
    where: {
      userId,
      isActive: true,
      status: { not: "DISCONNECTED" },
      healthRevokedAt: null,
      coachRevokedAt: null,
      healthConsentAt: { not: null },
      coachConsentAt: { not: null },
    },
  });
  if (connections.length === 0) {
    return formatCoachHealthSummary({ coachAllowed: false, lines: [] });
  }
  const to = new Date();
  const from = new Date(to.getTime() - 36 * 60 * 60 * 1000);
  const lines: CoachHealthLine[] = [];
  if (connections.some((row) => allows(row, "activity"))) {
    const steps = await listDayReadingsForUser({
      userId,
      metricType: "STEPS",
      from,
      to,
      limit: 500,
    });
    const summary = summarizeSummableDay(steps.rows, { truncated: steps.truncated });
    if (summary.value != null) {
      lines.push({
        label: "Schritte",
        value: Math.round(summary.value),
        unit: "Schritte",
        period: "letzte 36 Stunden",
        fresh: true,
        source: "importierte Messung",
      });
    }
  }
  if (connections.some((row) => allows(row, "sleep"))) {
    const sessions = await listSleepSessionsForUser({
      userId,
      from: new Date(to.getTime() - 14 * 24 * 60 * 60 * 1000),
      to,
      limit: 50,
    });
    const nights = summarizeSleepNights(
      sessions.map((row) => ({
        ...row,
        kind: inferSleepKind(row),
        timeZone: row.sourceTimezone || "Europe/Vienna",
      }))
    );
    const latest = nights.filter((night) => night.durationSec != null).at(-1);
    if (latest?.durationSec != null) {
      const yesterday = new Date(to.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      lines.push({
        label: "Schlaf",
        value: Math.round((latest.durationSec / 3600) * 10) / 10,
        unit: "h",
        period: `Aufwachtag ${latest.wakeDay}`,
        fresh: latest.wakeDay >= yesterday,
        source: "importierte Messung",
      });
    }
  }
  return formatCoachHealthSummary({ coachAllowed: true, lines });
}
