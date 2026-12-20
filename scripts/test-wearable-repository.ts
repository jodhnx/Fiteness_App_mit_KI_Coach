/**
 * Repository checks against the isolated test database only.
 * Requires ALLOW_LOCAL_DATABASE=true and DATABASE_URL on 127.0.0.1:55432/nexform_wearable_test.
 */
export {};
const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test") ||
  /supabase/i.test(url)
) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
const { prisma } = await import("../src/lib/prisma");
const { upsertMeasurementForUser, listMeasurementsForUser, listSleepSessionsForUser } =
  await import("../src/lib/wearables/repository");

let failed = 0;
function assert(name: string, cond: boolean, detail?: unknown) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
    return;
  }
  console.log("OK  ", name);
}

let rejected = false;
try {
  await upsertMeasurementForUser({
    userId: "user-b",
    connectionId: "conn-a",
    connectionUserId: "user-b",
    metricType: "STEPS",
    value: 1,
    unit: "count",
    startAt: new Date("2026-06-01T00:00:00.000Z"),
    endAt: null,
    source: null,
    deviceName: null,
    externalSampleId: null,
    deduplicationKey: "repo-foreign-key",
    sourceTimezone: "Europe/Vienna",
    aggregationType: "DAILY",
  });
} catch {
  rejected = true;
}
assert("foreign connection rejected", rejected);

const created = await upsertMeasurementForUser({
  userId: "user-a",
  connectionId: "conn-a",
  connectionUserId: "user-a",
  metricType: "STEPS",
  value: 10,
  unit: "count",
  startAt: new Date("2026-06-01T00:00:00.000Z"),
  endAt: null,
  source: "APPLE_HEALTH",
  deviceName: null,
  externalSampleId: null,
  deduplicationKey: "repo-key-0001",
  sourceTimezone: "Europe/Vienna",
  aggregationType: "DAILY",
});
assert("created", created === "created");

const updated = await upsertMeasurementForUser({
  userId: "user-a",
  connectionId: "conn-a",
  connectionUserId: "user-a",
  metricType: "STEPS",
  value: 15,
  unit: "count",
  startAt: new Date("2026-06-01T00:00:00.000Z"),
  endAt: null,
  source: "APPLE_HEALTH",
  deviceName: null,
  externalSampleId: null,
  deduplicationKey: "repo-key-0001",
  sourceTimezone: "Europe/Vienna",
  aggregationType: "DAILY",
});
assert("updated", updated === "updated");

await prisma.wearableConnection.update({
  where: { id: "conn-a" },
  data: {
    status: "CONNECTED",
    isActive: true,
    healthConsentAt: new Date("2026-06-01T00:00:00.000Z"),
    healthRevokedAt: null,
    grantedCategories: "activity",
    coachConsentAt: null,
    coachRevokedAt: null,
  },
});

const own = await listMeasurementsForUser({
  userId: "user-a",
  metricType: "STEPS",
  from: new Date("2026-05-01T00:00:00.000Z"),
  to: new Date("2026-07-01T00:00:00.000Z"),
  limit: 20,
});
const other = await listMeasurementsForUser({
  userId: "user-b",
  from: new Date("2020-01-01T00:00:00.000Z"),
  to: new Date("2030-01-01T00:00:00.000Z"),
  limit: 20,
});
assert(
  "owner sees updated value",
  own.some((row) => row.deduplicationKey === "repo-key-0001" && row.value === 15)
);
assert(
  "other user sees none of these",
  other.every((row) => row.deduplicationKey !== "repo-key-0001")
);

await prisma.wearableConnection.update({
  where: { id: "conn-a" },
  data: {
    status: "CONNECTED",
    isActive: true,
    healthConsentAt: new Date("2026-06-01T00:00:00.000Z"),
    healthRevokedAt: null,
    grantedCategories: "activity",
    coachConsentAt: null,
    coachRevokedAt: null,
  },
});
await prisma.wearableMeasurement.deleteMany({
  where: { deduplicationKey: { in: ["display-steps", "display-heart"] } },
});
await prisma.wearableMeasurement.createMany({
  data: [
    {
      userId: "user-a",
      connectionId: "conn-a",
      metricType: "STEPS",
      value: 10,
      unit: "count",
      startAt: new Date("2026-06-15T12:00:00.000Z"),
      deduplicationKey: "display-steps",
      aggregationType: "DAILY",
    },
    {
      userId: "user-a",
      connectionId: "conn-a",
      metricType: "HEART_RATE",
      value: 70,
      unit: "bpm",
      startAt: new Date("2026-06-15T12:00:00.000Z"),
      deduplicationKey: "display-heart",
      aggregationType: "AVERAGE",
      externalSampleId: "stat:mean",
    },
  ],
});
const visible = await listMeasurementsForUser({
  userId: "user-a",
  from: new Date("2026-06-15T00:00:00.000Z"),
  to: new Date("2026-06-15T23:00:00.000Z"),
  limit: 20,
});
assert(
  "display keeps the granted category",
  visible.some((row) => row.deduplicationKey === "display-steps") &&
    visible.every((row) => row.deduplicationKey !== "display-heart")
);
const edge = await listMeasurementsForUser({
  userId: "user-a",
  from: new Date("2026-06-15T12:00:00.000Z"),
  to: new Date("2026-06-15T12:00:00.000Z"),
  limit: 20,
});
assert("inclusive timestamp stays visible", edge.some((row) => row.deduplicationKey === "display-steps"));
await prisma.wearableConnection.update({
  where: { id: "conn-a" },
  data: { healthRevokedAt: new Date("2026-06-16T00:00:00.000Z") },
});
const revoked = await listMeasurementsForUser({
  userId: "user-a",
  from: new Date("2026-06-01T00:00:00.000Z"),
  to: new Date("2026-07-01T00:00:00.000Z"),
  limit: 20,
});
assert("revoked display is empty", revoked.length === 0);
await prisma.wearableConnection.update({
  where: { id: "conn-a" },
  data: {
    status: "CONNECTED",
    isActive: false,
    healthRevokedAt: null,
    grantedCategories: "activity",
  },
});
const inactive = await listMeasurementsForUser({
  userId: "user-a",
  from: new Date("2026-06-01T00:00:00.000Z"),
  to: new Date("2026-07-01T00:00:00.000Z"),
  limit: 20,
});
assert("inactive connection stays hidden", inactive.length === 0);
await prisma.wearableConnection.update({
  where: { id: "conn-a" },
  data: {
    status: "CONNECTED",
    isActive: true,
    healthRevokedAt: null,
    grantedCategories: "sleep",
  },
});
await prisma.wearableSleepSession.deleteMany({
  where: { deduplicationKey: "display-sleep" },
});
await prisma.wearableSleepSession.create({
  data: {
    userId: "user-a",
    connectionId: "conn-a",
    deduplicationKey: "display-sleep",
    startAt: new Date("2026-06-01T22:00:00.000Z"),
    endAt: new Date("2026-06-02T06:00:00.000Z"),
    durationSec: 28800,
    sourceTimezone: "Europe/Vienna",
  },
});
const reaching = await listSleepSessionsForUser({
  userId: "user-a",
  from: new Date("2026-06-02T00:00:00.000Z"),
  to: new Date("2026-06-02T12:00:00.000Z"),
  limit: 10,
});
const later = await listSleepSessionsForUser({
  userId: "user-a",
  from: new Date("2026-06-03T00:00:00.000Z"),
  to: new Date("2026-06-03T12:00:00.000Z"),
  limit: 10,
});
assert("sleep that starts earlier still counts", reaching.length === 1 && later.length === 0);
await prisma.wearableConnection.update({
  where: { id: "conn-a" },
  data: { status: "DISCONNECTED", isActive: false },
});
const disconnected = await listSleepSessionsForUser({
  userId: "user-a",
  from: new Date("2026-06-01T00:00:00.000Z"),
  to: new Date("2026-06-03T00:00:00.000Z"),
  limit: 10,
});
assert("disconnected sleep stays hidden", disconnected.length === 0);
await prisma.wearableMeasurement.deleteMany({
  where: { deduplicationKey: { in: ["display-steps", "display-heart"] } },
});
await prisma.wearableSleepSession.deleteMany({
  where: { deduplicationKey: "display-sleep" },
});

if (failed) process.exit(1);
console.log("\nrepository tests passed");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
