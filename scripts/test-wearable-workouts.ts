/**
 * Workout import, correction, isolation and delete. Isolated test database only.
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

const workoutBody = {
  data: {
    workouts: [
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        name: "Running",
        start: "2024-02-06 07:00:00 -0800",
        end: "2024-02-06 07:30:00 -0800",
        duration: 1800,
        distance: { qty: 5, units: "km" },
        activeEnergyBurned: { qty: 350, units: "kcal" },
        source: { name: "Apple Watch", identifier: "com.apple.health" },
      },
    ],
  },
};

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { grantOwnConsent, revokeOwnConsent } = await import("../src/lib/wearables/consent-store");
  const { issueWearableCredential } = await import("../src/lib/wearables/credential-store");
  const { importHealthAutoExport } = await import("../src/lib/wearables/sync");
  const { deleteOwnImportedData } = await import("../src/lib/wearables/connection-service");
  const { listActivities } = await import("../src/lib/activity-service");

  let failed = 0;
  function assert(name: string, cond: boolean, detail?: unknown) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name, detail ?? "");
      return;
    }
    console.log("OK  ", name);
  }

  await prisma.enduranceActivity.deleteMany({
    where: { externalId: "550e8400-e29b-41d4-a716-446655440000" },
  });
  const manual = await prisma.enduranceActivity.create({
    data: {
      userId: "user-a",
      type: "RUNNING",
      durationSec: 600,
      notes: "manuell",
    },
  });
  const foreignBefore = await prisma.enduranceActivity.count({ where: { userId: "user-b" } });

  await prisma.wearableConnection.update({
    where: { id: "conn-a" },
    data: {
      isActive: true,
      status: "PENDING",
      disconnectedAt: null,
      healthConsentAt: null,
      healthRevokedAt: null,
      grantedCategories: null,
    },
  });
  const token = await issueWearableCredential({ userId: "user-a", connectionId: "conn-a" });
  await grantOwnConsent({
    userId: "user-a",
    connectionId: "conn-a",
    categories: ["activity"],
  });
  const denied = await importHealthAutoExport({
    rawToken: token.raw,
    body: workoutBody,
    aggregationHeader: "minutes",
    byteLength: 200,
  });
  const storedDenied = await prisma.enduranceActivity.count({
    where: { connectionId: "conn-a", externalId: "550e8400-e29b-41d4-a716-446655440000" },
  });
  assert("workouts category required", storedDenied === 0 && denied.created === 0);

  await grantOwnConsent({
    userId: "user-a",
    connectionId: "conn-a",
    categories: ["workouts"],
  });
  const first = await importHealthAutoExport({
    rawToken: token.raw,
    body: workoutBody,
    aggregationHeader: "minutes",
    byteLength: 200,
  });
  const second = await importHealthAutoExport({
    rawToken: token.raw,
    body: workoutBody,
    aggregationHeader: "minutes",
    byteLength: 200,
  });
  const rows = await prisma.enduranceActivity.findMany({
    where: { connectionId: "conn-a", externalId: "550e8400-e29b-41d4-a716-446655440000" },
  });
  assert("first workout stored", first.status === "SUCCESS" && rows.length === 1, first);
  assert("repeat updates same row", second.updated === 1 && rows.length === 1, second);
  assert("linked to own connection", rows[0]?.userId === "user-a" && rows[0]?.distanceM === 5000);

  const corrected = await importHealthAutoExport({
    rawToken: token.raw,
    body: {
      data: {
        workouts: [{ ...workoutBody.data.workouts[0], duration: 1900, distance: { qty: 5.2, units: "km" } }],
      },
    },
    aggregationHeader: "minutes",
    byteLength: 220,
  });
  const afterCorrection = await prisma.enduranceActivity.findFirst({
    where: { connectionId: "conn-a", externalId: "550e8400-e29b-41d4-a716-446655440000" },
  });
  assert(
    "correction updates duration",
    corrected.updated === 1 && afterCorrection?.durationSec === 1900 && afterCorrection.distanceM === 5200
  );

  const manualKept = await prisma.enduranceActivity.findUnique({ where: { id: manual.id } });
  assert("manual activity unchanged", manualKept?.durationSec === 600 && manualKept.connectionId == null);

  const visible = await listActivities("user-a", 50);
  assert(
    "history shows imported and manual",
    visible.some((row) => row.id === manual.id) &&
      visible.some((row) => row.externalId === "550e8400-e29b-41d4-a716-446655440000")
  );

  await revokeOwnConsent({ userId: "user-a", connectionId: "conn-a" });
  const hidden = await listActivities("user-a", 50);
  assert(
    "revoked workouts hidden, manual stays",
    hidden.some((row) => row.id === manual.id) &&
      !hidden.some((row) => row.externalId === "550e8400-e29b-41d4-a716-446655440000")
  );
  const blocked = await importHealthAutoExport({
    rawToken: token.raw,
    body: workoutBody,
    aggregationHeader: "minutes",
    byteLength: 200,
  });
  assert("revoke blocks later import", blocked.errorCode === "CONSENT");

  await grantOwnConsent({
    userId: "user-a",
    connectionId: "conn-a",
    categories: ["workouts"],
  });
  await deleteOwnImportedData({ userId: "user-a", connectionId: "conn-a", confirm: "LÖSCHEN" });
  const afterDelete = await prisma.enduranceActivity.count({
    where: { connectionId: "conn-a" },
  });
  const manualAfterDelete = await prisma.enduranceActivity.findUnique({ where: { id: manual.id } });
  const foreignAfter = await prisma.enduranceActivity.count({ where: { userId: "user-b" } });
  assert("selective delete removes imported workout", afterDelete === 0);
  assert("manual survives delete", manualAfterDelete?.id === manual.id);
  assert("second account unchanged", foreignAfter === foreignBefore);

  await prisma.enduranceActivity.delete({ where: { id: manual.id } });

  if (failed) process.exit(1);
  console.log("\nwearable workout tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
