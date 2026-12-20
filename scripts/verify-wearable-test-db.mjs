/**
 * Isolated local wearable schema checks. Refuses any non-local target.
 * Run with NEXFORM_TEST_DATABASE_URL=postgresql://...@127.0.0.1:55432/nexform_wearable_test
 */
import pg from "pg";

const url = process.env.NEXFORM_TEST_DATABASE_URL ?? "";
if (!url.includes("@127.0.0.1:55432/nexform_wearable_test")) {
  console.error("REFUSED: target is not the isolated test database");
  process.exit(1);
}
if (/supabase|amazonaws|pooler/i.test(url)) {
  console.error("REFUSED: production-like host");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();

const db = await client.query("SELECT current_database() AS name, inet_server_port() AS port");
if (db.rows[0].name !== "nexform_wearable_test") {
  throw new Error("wrong database");
}

const tables = await client.query(
  `SELECT tablename FROM pg_tables
   WHERE schemaname = 'public'
     AND tablename IN ('WearableConnection','WearableMeasurement','WearableSleepSession','WearableSyncLog')
   ORDER BY tablename`
);
if (tables.rows.length !== 4) throw new Error("missing wearable tables");

const indexes = await client.query(
  `SELECT indexname FROM pg_indexes
   WHERE schemaname = 'public' AND tablename = 'WearableMeasurement'`
);
const indexNames = indexes.rows.map((r) => r.indexname);
for (const name of [
  "WearableMeasurement_connectionId_deduplicationKey_key",
  "WearableMeasurement_userId_metricType_startAt_idx",
  "WearableMeasurement_userId_startAt_idx",
]) {
  if (!indexNames.includes(name)) throw new Error(`missing index ${name}`);
}

const fks = await client.query(
  `SELECT conname FROM pg_constraint
   WHERE contype = 'f' AND conname LIKE 'Wearable%'`
);
const fkNames = fks.rows.map((r) => r.conname);
if (!fkNames.includes("WearableMeasurement_connection_user_fkey")) {
  throw new Error("missing composite foreign key");
}

await client.query("BEGIN");
await client.query(
  `INSERT INTO "User" (id, email, "updatedAt") VALUES
   ('user-a', 'a@example.test', NOW()),
   ('user-b', 'b@example.test', NOW())`
);
await client.query(
  `INSERT INTO "WearableConnection"
     (id, "userId", provider, status, "isActive", "updatedAt")
   VALUES
     ('conn-a', 'user-a', 'HEALTH_AUTO_EXPORT', 'NOT_CONFIGURED', false, NOW())`
);
await client.query(
  `INSERT INTO "WearableMeasurement"
     (id, "userId", "connectionId", "metricType", value, unit, "startAt",
      "deduplicationKey", "aggregationType", "updatedAt")
   VALUES
     ('m1', 'user-a', 'conn-a', 'STEPS', 100, 'count', NOW(), 'key-1', 'DAILY', NOW())`
);

async function expectReject(label, sql) {
  await client.query("SAVEPOINT expected_fail");
  try {
    await client.query(sql);
    throw new Error(`${label} was accepted`);
  } catch (error) {
    if (error instanceof Error && error.message.endsWith("was accepted")) throw error;
    await client.query("ROLLBACK TO SAVEPOINT expected_fail");
    return true;
  }
}

const crossUserRejected = await expectReject(
  "cross-user connection",
  `INSERT INTO "WearableMeasurement"
     (id, "userId", "connectionId", "metricType", value, unit, "startAt",
      "deduplicationKey", "aggregationType", "updatedAt")
   VALUES
     ('m2', 'user-b', 'conn-a', 'STEPS', 5, 'count', NOW(), 'key-2', 'DAILY', NOW())`
);
const missingConnectionRejected = await expectReject(
  "missing connection",
  `INSERT INTO "WearableMeasurement"
     (id, "userId", "connectionId", "metricType", value, unit, "startAt",
      "deduplicationKey", "aggregationType", "updatedAt")
   VALUES
     ('m3', 'user-a', 'missing', 'STEPS', 5, 'count', NOW(), 'key-3', 'DAILY', NOW())`
);
const duplicateRejected = await expectReject(
  "duplicate key",
  `INSERT INTO "WearableMeasurement"
     (id, "userId", "connectionId", "metricType", value, unit, "startAt",
      "deduplicationKey", "aggregationType", "updatedAt")
   VALUES
     ('m4', 'user-a', 'conn-a', 'STEPS', 999, 'count', NOW(), 'key-1', 'DAILY', NOW())`
);

await client.query(
  `UPDATE "WearableMeasurement" SET value = 120, "updatedAt" = NOW()
   WHERE "connectionId" = 'conn-a' AND "deduplicationKey" = 'key-1'`
);
const updated = await client.query(
  `SELECT value FROM "WearableMeasurement" WHERE id = 'm1'`
);
if (Number(updated.rows[0].value) !== 120) throw new Error("aggregate was not updated");

const before = await client.query(`SELECT COUNT(*)::int AS n FROM "User"`);
await client.query("COMMIT");

console.log(
  JSON.stringify({
    database: db.rows[0].name,
    tables: tables.rows.map((r) => r.tablename),
    usersBeforeRedeploy: before.rows[0].n,
    crossUserRejected,
    missingConnectionRejected,
    duplicateRejected,
    updatedValue: Number(updated.rows[0].value),
  })
);
await client.end();
