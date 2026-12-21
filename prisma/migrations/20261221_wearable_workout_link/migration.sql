-- Link imported workouts to the owning wearable connection.
-- Manual activities keep connectionId null.

ALTER TABLE "EnduranceActivity" ADD COLUMN "connectionId" TEXT;

CREATE UNIQUE INDEX "EnduranceActivity_connectionId_externalId_key" ON "EnduranceActivity"("connectionId", "externalId");
CREATE INDEX "EnduranceActivity_connectionId_idx" ON "EnduranceActivity"("connectionId");

ALTER TABLE "EnduranceActivity"
  ADD CONSTRAINT "EnduranceActivity_connectionId_fkey"
  FOREIGN KEY ("connectionId") REFERENCES "WearableConnection"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
