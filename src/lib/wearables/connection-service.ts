/**
 * Health Auto Export connections stay PENDING until a validated import.
 * Callers must pass the authenticated user id, never a client-supplied one.
 */

import { prisma } from "@/lib/prisma";
import { revokeWearableCredentials } from "@/lib/wearables/credential-store";

export async function listOwnConnections(userId: string) {
  return prisma.wearableConnection.findMany({
    where: { userId },
    select: {
      id: true,
      provider: true,
      displayName: true,
      status: true,
      isActive: true,
      lastSyncAt: true,
      lastSyncAttemptAt: true,
      lastErrorCode: true,
      grantedCategories: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createHealthAutoExportConnection(input: {
  userId: string;
  displayName?: string | null;
}) {
  const existing = await prisma.wearableConnection.findUnique({
    where: { userId_provider: { userId: input.userId, provider: "HEALTH_AUTO_EXPORT" } },
    select: { id: true, status: true },
  });
  if (existing) return existing;
  return prisma.wearableConnection.create({
    data: {
      userId: input.userId,
      provider: "HEALTH_AUTO_EXPORT",
      displayName: input.displayName ?? "Health Auto Export",
      status: "PENDING",
      isActive: false,
    },
    select: { id: true, status: true },
  });
}

export async function updateOwnConnection(input: {
  userId: string;
  connectionId: string;
  displayName: string;
}) {
  const updated = await prisma.wearableConnection.updateMany({
    where: { id: input.connectionId, userId: input.userId },
    data: { displayName: input.displayName.slice(0, 80) },
  });
  if (updated.count !== 1) {
    throw new Error("Verbindung nicht gefunden");
  }
}

/** Stops future imports. Stored measurements stay until a separate delete. */
export async function disconnectOwnConnection(input: {
  userId: string;
  connectionId: string;
}) {
  const updated = await prisma.wearableConnection.updateMany({
    where: { id: input.connectionId, userId: input.userId },
    data: {
      status: "DISCONNECTED",
      isActive: false,
      disconnectedAt: new Date(),
    },
  });
  if (updated.count !== 1) throw new Error("Verbindung nicht gefunden");
  await revokeWearableCredentials(input);
}

/** Deletes imported rows for one own connection. The connection itself stays. */
export async function deleteOwnImportedData(input: {
  userId: string;
  connectionId: string;
  confirm: string;
}) {
  if (input.confirm !== "LÖSCHEN") {
    throw new Error("Bestätigung fehlt");
  }
  const owned = await prisma.wearableConnection.findFirst({
    where: { id: input.connectionId, userId: input.userId },
    select: { id: true },
  });
  if (!owned) throw new Error("Verbindung nicht gefunden");
  const where = { connectionId: input.connectionId, userId: input.userId };
  const [measurements, sleep, logs, workouts] = await prisma.$transaction([
    prisma.wearableMeasurement.deleteMany({ where }),
    prisma.wearableSleepSession.deleteMany({ where }),
    prisma.wearableSyncLog.deleteMany({ where }),
    prisma.enduranceActivity.deleteMany({
      where: { connectionId: input.connectionId, userId: input.userId },
    }),
  ]);
  return {
    measurements: measurements.count,
    sleep: sleep.count,
    logs: logs.count,
    workouts: workouts.count,
  };
}
