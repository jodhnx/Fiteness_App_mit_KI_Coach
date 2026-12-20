-- Additive credential store. Hash only. No existing rows are deleted.

CREATE TABLE "WearableCredential" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "connectionId" TEXT NOT NULL,
  "publicId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "lastUsedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WearableCredential_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WearableCredential_publicId_key" ON "WearableCredential"("publicId");
CREATE UNIQUE INDEX "WearableCredential_tokenHash_key" ON "WearableCredential"("tokenHash");
CREATE INDEX "WearableCredential_connectionId_revokedAt_idx" ON "WearableCredential"("connectionId", "revokedAt");

ALTER TABLE "WearableCredential"
  ADD CONSTRAINT "WearableCredential_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WearableCredential"
  ADD CONSTRAINT "WearableCredential_connection_user_fkey"
  FOREIGN KEY ("connectionId", "userId") REFERENCES "WearableConnection"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
