/**
 * Concurrent duplicate insert on the isolated test database only.
 */
import pg from "pg";

const url = process.env.NEXFORM_TEST_DATABASE_URL ?? "";
if (!url.includes("@127.0.0.1:55432/nexform_wearable_test") || /supabase/i.test(url)) {
  console.error("REFUSED");
  process.exit(1);
}

const a = new pg.Client({ connectionString: url });
const b = new pg.Client({ connectionString: url });
await a.connect();
await b.connect();

const sql = `INSERT INTO "WearableMeasurement"
  (id, "userId", "connectionId", "metricType", value, unit, "startAt",
   "deduplicationKey", "aggregationType", "updatedAt")
 VALUES ($1, 'user-a', 'conn-a', 'STEPS', 7, 'count', NOW(), 'parallel-key', 'DAILY', NOW())`;

const results = await Promise.allSettled([
  a.query(sql, ["p1"]),
  b.query(sql, ["p2"]),
]);
const ok = results.filter((r) => r.status === "fulfilled").length;
const rejected = results.filter((r) => r.status === "rejected").length;
const count = await a.query(
  `SELECT COUNT(*)::int AS n FROM "WearableMeasurement" WHERE "deduplicationKey" = 'parallel-key'`
);
if (ok !== 1 || rejected !== 1 || count.rows[0].n !== 1) {
  console.error(JSON.stringify({ ok, rejected, rows: count.rows[0].n }));
  process.exit(1);
}
console.log(JSON.stringify({ parallelAccepted: ok, parallelRejected: rejected, rows: count.rows[0].n }));
await a.end();
await b.end();
