import { prisma } from "@/lib/prisma";
import type { NormalizedMeasurement } from "@/lib/wearables/validation";

/**
 * All reads and writes filter by the authenticated user.
 * The composite FK also rejects a connection that belongs to someone else.
 * Not called from product routes in Phase 1.
 */

export async function listMeasurementsForUser(input: {
  userId: string;
  metricType?: NormalizedMeasurement["metricType"];
  from: Date;
  to: Date;
  limit?: number;
}) {
  return prisma.wearableMeasurement.findMany({
    where: {
      userId: input.userId,
      ...(input.metricType ? { metricType: input.metricType } : {}),
      startAt: { gte: input.from, lte: input.to },
    },
    orderBy: { startAt: "asc" },
    take: Math.min(input.limit ?? 500, 2000),
  });
}

export async function upsertMeasurementForUser(
  row: NormalizedMeasurement
): Promise<"created" | "updated"> {
  const connection = await prisma.wearableConnection.findFirst({
    where: { id: row.connectionId, userId: row.userId },
    select: { id: true },
  });
  if (!connection) {
    throw new Error("Verbindung gehört nicht zu diesem Benutzer");
  }

  const existing = await prisma.wearableMeasurement.findUnique({
    where: {
      connectionId_deduplicationKey: {
        connectionId: row.connectionId,
        deduplicationKey: row.deduplicationKey,
      },
    },
    select: { id: true, userId: true },
  });
  if (existing && existing.userId !== row.userId) {
    throw new Error("Duplikatschlüssel gehört einem anderen Benutzer");
  }

  if (existing) {
    await prisma.wearableMeasurement.update({
      where: { id: existing.id },
      data: {
        value: row.value,
        unit: row.unit,
        endAt: row.endAt ?? null,
        source: row.source ?? null,
        deviceName: row.deviceName ?? null,
        sourceTimezone: row.sourceTimezone ?? null,
        aggregationType: row.aggregationType,
        importedAt: new Date(),
      },
    });
    return "updated";
  }

  await prisma.wearableMeasurement.create({
    data: {
      userId: row.userId,
      connectionId: row.connectionId,
      metricType: row.metricType,
      value: row.value,
      unit: row.unit,
      startAt: row.startAt,
      endAt: row.endAt ?? null,
      source: row.source ?? null,
      deviceName: row.deviceName ?? null,
      externalSampleId: row.externalSampleId ?? null,
      deduplicationKey: row.deduplicationKey,
      sourceTimezone: row.sourceTimezone ?? null,
      aggregationType: row.aggregationType,
    },
  });
  return "created";
}
