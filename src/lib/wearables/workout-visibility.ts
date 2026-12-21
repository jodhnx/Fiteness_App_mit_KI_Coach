import { prisma } from "@/lib/prisma";
import { assertWearableConsent, ConsentDeniedError } from "@/lib/wearables/consent";
import { consentStateFromRow } from "@/lib/wearables/consent-store";

/** Imported workouts stay hidden when the workouts category is not granted. Manual rows stay visible. */
export async function allowedWorkoutConnectionIds(userId: string): Promise<Set<string>> {
  const rows = await prisma.wearableConnection.findMany({
    where: { userId },
    select: {
      id: true,
      status: true,
      healthConsentAt: true,
      healthRevokedAt: true,
      coachConsentAt: true,
      coachRevokedAt: true,
      grantedCategories: true,
    },
  });
  const allowed = new Set<string>();
  for (const row of rows) {
    try {
      assertWearableConsent(consentStateFromRow(row), "display", "workouts");
      allowed.add(row.id);
    } catch (error) {
      if (!(error instanceof ConsentDeniedError)) throw error;
    }
  }
  return allowed;
}

export function isVisibleEnduranceActivity(
  row: { connectionId: string | null },
  allowed: Set<string>
): boolean {
  if (!row.connectionId) return true;
  return allowed.has(row.connectionId);
}
