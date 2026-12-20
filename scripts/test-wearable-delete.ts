/**
 * Delete only the caller's imported rows. Isolated test database.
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
  const { deleteOwnImportedData } = await import("../src/lib/wearables/connection-service");
  const { aggregateMetricValues, groupSummableByLocalDay } = await import(
    "../src/lib/wearables/aggregation"
  );

  let failed = 0;
  function assert(name: string, cond: boolean) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name);
      return;
    }
    console.log("OK  ", name);
  }

  assert(
    "daily not added to sample",
    aggregateMetricValues("STEPS", [
      { value: 5000, aggregationType: "DAILY" },
      { value: 5000, aggregationType: "SAMPLE" },
    ]) === 5000
  );
  assert(
    "missing series is null",
    aggregateMetricValues("STEPS", []) === null
  );
  const grouped = groupSummableByLocalDay("STEPS", [
    {
      value: 5000,
      aggregationType: "DAILY",
      startAt: new Date("2026-06-02T12:00:00.000Z"),
    },
    {
      value: 5000,
      aggregationType: "SAMPLE",
      startAt: new Date("2026-06-02T12:30:00.000Z"),
    },
    {
      value: 3000,
      aggregationType: "DAILY",
      startAt: new Date("2026-06-03T12:00:00.000Z"),
    },
  ]);
  assert(
    "local days do not double count",
    grouped.length === 2 && grouped[0]?.value === 5000 && grouped[1]?.value === 3000
  );
  assert(
    "energy prefers the daily total",
    aggregateMetricValues("ACTIVE_ENERGY", [
      { value: 400, aggregationType: "DAILY" },
      { value: 80, aggregationType: "SAMPLE" },
    ]) === 400
  );
  assert(
    "distance sums separate intervals",
    aggregateMetricValues("DISTANCE", [
      { value: 1000, aggregationType: "INTERVAL" },
      { value: 500, aggregationType: "INTERVAL" },
    ]) === 1500
  );

  await prisma.wearableMeasurement.deleteMany({
    where: { deduplicationKey: { in: ["delete-key-user-a", "delete-key-user-b"] } },
  });
  await prisma.wearableMeasurement.create({
    data: {
      userId: "user-a",
      connectionId: "conn-a",
      metricType: "STEPS",
      value: 42,
      unit: "count",
      startAt: new Date("2026-04-01T00:00:00.000Z"),
      deduplicationKey: "delete-key-user-a",
      aggregationType: "DAILY",
    },
  });
  const other = await prisma.wearableConnection.findFirst({
    where: { userId: "user-b", provider: "HEALTH_AUTO_EXPORT" },
    select: { id: true },
  });
  if (!other) throw new Error("user-b connection missing");
  await prisma.wearableMeasurement.create({
    data: {
      userId: "user-b",
      connectionId: other.id,
      metricType: "STEPS",
      value: 7,
      unit: "count",
      startAt: new Date("2026-04-01T00:00:00.000Z"),
      deduplicationKey: "delete-key-user-b",
      aggregationType: "DAILY",
    },
  });

  let unconfirmed = false;
  try {
    await deleteOwnImportedData({
      userId: "user-a",
      connectionId: "conn-a",
      confirm: "nein",
    });
  } catch {
    unconfirmed = true;
  }
  assert("confirmation required", unconfirmed);

  let foreign = false;
  try {
    await deleteOwnImportedData({
      userId: "user-b",
      connectionId: "conn-a",
      confirm: "LÖSCHEN",
    });
  } catch {
    foreign = true;
  }
  assert("foreign delete rejected", foreign);

  const removed = await deleteOwnImportedData({
    userId: "user-a",
    connectionId: "conn-a",
    confirm: "LÖSCHEN",
  });
  const ownLeft = await prisma.wearableMeasurement.count({
    where: { deduplicationKey: "delete-key-user-a" },
  });
  const otherLeft = await prisma.wearableMeasurement.count({
    where: { deduplicationKey: "delete-key-user-b" },
  });
  const connectionLeft = await prisma.wearableConnection.count({
    where: { id: "conn-a" },
  });
  assert("own row deleted", removed.measurements >= 1 && ownLeft === 0);
  assert("other user kept", otherLeft === 1);
  assert("connection kept", connectionLeft === 1);
  await prisma.wearableMeasurement.deleteMany({
    where: { deduplicationKey: "delete-key-user-b" },
  });

  await prisma.user.deleteMany({
    where: { email: "wearable-delete-cascade@example.test" },
  });
  const orphan = await prisma.user.create({
    data: { email: "wearable-delete-cascade@example.test", name: "Cascade" },
  });
  const orphanConnection = await prisma.wearableConnection.create({
    data: {
      userId: orphan.id,
      provider: "HEALTH_AUTO_EXPORT",
      status: "CONNECTED",
    },
  });
  await prisma.wearableMeasurement.create({
    data: {
      userId: orphan.id,
      connectionId: orphanConnection.id,
      metricType: "STEPS",
      value: 1,
      unit: "count",
      startAt: new Date("2026-04-02T00:00:00.000Z"),
      deduplicationKey: "cascade-key",
      aggregationType: "DAILY",
    },
  });
  await prisma.wearableCredential.create({
    data: {
      userId: orphan.id,
      connectionId: orphanConnection.id,
      publicId: "cascade-public",
      tokenHash: "cascade-hash",
    },
  });
  await prisma.user.delete({ where: { id: orphan.id } });
  const leftover = await prisma.wearableConnection.count({
    where: { id: orphanConnection.id },
  });
  const leftoverRows = await prisma.wearableMeasurement.count({
    where: { userId: orphan.id },
  });
  const leftoverTokens = await prisma.wearableCredential.count({
    where: { userId: orphan.id },
  });
  assert("account cascade removes connection", leftover === 0);
  assert("account cascade removes rows", leftoverRows === 0);
  assert("account cascade removes tokens", leftoverTokens === 0);

  if (failed) process.exit(1);
  console.log("\ndelete tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
