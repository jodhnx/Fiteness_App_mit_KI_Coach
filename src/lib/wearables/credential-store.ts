/**
 * Persists only token hashes. The raw token leaves this module once,
 * in the return value of issue/rotate, and is never written to the database.
 */

import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createWearableToken, hashWearableToken } from "@/lib/wearables/credentials";

export type VerifiedWearableToken = {
  userId: string;
  connectionId: string;
};

export class CredentialDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CredentialDeniedError";
  }
}

async function assertOwnConnection(userId: string, connectionId: string) {
  const connection = await prisma.wearableConnection.findFirst({
    where: { id: connectionId, userId },
    select: { id: true },
  });
  if (!connection) {
    throw new CredentialDeniedError("Verbindung gehört nicht zu diesem Benutzer");
  }
}

export async function issueWearableCredential(input: {
  userId: string;
  connectionId: string;
  expiresAt?: Date | null;
}) {
  await assertOwnConnection(input.userId, input.connectionId);
  const issued = createWearableToken();
  await prisma.wearableCredential.create({
    data: {
      userId: input.userId,
      connectionId: input.connectionId,
      publicId: randomBytes(9).toString("base64url"),
      tokenHash: issued.hash,
      expiresAt: input.expiresAt ?? null,
    },
  });
  return { raw: issued.raw };
}

export async function verifyWearableCredential(
  rawToken: string
): Promise<VerifiedWearableToken> {
  const tokenHash = hashWearableToken(rawToken);
  const rows = await prisma.$queryRaw<VerifiedWearableToken[]>`
    UPDATE "WearableCredential" AS c
    SET "lastUsedAt" = NOW()
    FROM "WearableConnection" AS w
    WHERE c."tokenHash" = ${tokenHash}
      AND c."revokedAt" IS NULL
      AND (c."expiresAt" IS NULL OR c."expiresAt" > NOW())
      AND w."id" = c."connectionId"
      AND w."userId" = c."userId"
      -- isActive turns true with the first stored import, so it cannot be required here.
      AND w."status" <> 'DISCONNECTED'
    RETURNING c."userId", c."connectionId"
  `;
  const row = rows[0];
  if (!row) throw new CredentialDeniedError("Token ungültig");
  return { userId: row.userId, connectionId: row.connectionId };
}

export async function revokeWearableCredentials(input: {
  userId: string;
  connectionId: string;
}) {
  await assertOwnConnection(input.userId, input.connectionId);
  await prisma.wearableCredential.updateMany({
    where: { userId: input.userId, connectionId: input.connectionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function rotateWearableCredential(input: {
  userId: string;
  connectionId: string;
}) {
  await assertOwnConnection(input.userId, input.connectionId);
  return prisma.$transaction(async (tx) => {
    await tx.wearableCredential.updateMany({
      where: { userId: input.userId, connectionId: input.connectionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const issued = createWearableToken();
    await tx.wearableCredential.create({
      data: {
        userId: input.userId,
        connectionId: input.connectionId,
        publicId: randomBytes(9).toString("base64url"),
        tokenHash: issued.hash,
        expiresAt: null,
      },
    });
    return { raw: issued.raw };
  });
}
