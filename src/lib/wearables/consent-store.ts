import { prisma } from "@/lib/prisma";
import {
  CONSENT_CATEGORIES,
  assertWearableConsent,
  type ConsentCategory,
  type ConsentPurpose,
  type WearableConsentState,
} from "@/lib/wearables/consent";

export const CONSENT_VERSION = "2026-12-14";

function parseCategories(raw: string | null): ConsentCategory[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is ConsentCategory =>
      (CONSENT_CATEGORIES as readonly string[]).includes(part)
    );
}

export function consentStateFromRow(row: {
  status: WearableConsentState["status"];
  healthConsentAt: Date | null;
  healthRevokedAt: Date | null;
  coachConsentAt: Date | null;
  coachRevokedAt: Date | null;
  grantedCategories: string | null;
}): WearableConsentState {
  return {
    status: row.status,
    healthConsentAt: row.healthConsentAt,
    healthRevokedAt: row.healthRevokedAt,
    coachConsentAt: row.coachConsentAt,
    coachRevokedAt: row.coachRevokedAt,
    grantedCategories: parseCategories(row.grantedCategories),
  };
}

async function ownConnection(userId: string, connectionId: string) {
  const row = await prisma.wearableConnection.findFirst({
    where: { id: connectionId, userId },
  });
  if (!row) throw new Error("Verbindung nicht gefunden");
  return row;
}

export async function grantOwnConsent(input: {
  userId: string;
  connectionId: string;
  categories: ConsentCategory[];
  allowCoach?: boolean;
}) {
  await ownConnection(input.userId, input.connectionId);
  const unique = [...new Set(input.categories)];
  await prisma.wearableConnection.update({
    where: { id: input.connectionId },
    data: {
      healthConsentAt: new Date(),
      healthConsentVersion: CONSENT_VERSION,
      grantedCategories: unique.join(","),
      healthRevokedAt: null,
      coachConsentAt: input.allowCoach ? new Date() : null,
      coachRevokedAt: null,
    },
  });
}

export async function revokeOwnConsent(input: { userId: string; connectionId: string }) {
  await ownConnection(input.userId, input.connectionId);
  await prisma.wearableConnection.update({
    where: { id: input.connectionId },
    data: { healthRevokedAt: new Date(), coachRevokedAt: new Date() },
  });
}

export async function assertStoredConsent(input: {
  userId: string;
  connectionId: string;
  purpose: ConsentPurpose;
  category: ConsentCategory;
}) {
  const row = await prisma.wearableConnection.findFirst({
    where: { id: input.connectionId, userId: input.userId },
  });
  if (!row) throw new Error("Verbindung nicht gefunden");
  assertWearableConsent(consentStateFromRow(row), input.purpose, input.category);
}
