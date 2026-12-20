/**
 * Consent blocks imports. Isolated test database only.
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

const steps = {
  data: {
    metrics: [
      {
        name: "step_count",
        units: "count",
        data: [{ qty: 8500, date: "2024-03-01 14:30:00 -0800", source: "Apple Watch" }],
      },
    ],
  },
};

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { grantOwnConsent, revokeOwnConsent } = await import("../src/lib/wearables/consent-store");
  const { issueWearableCredential } = await import("../src/lib/wearables/credential-store");
  const { importHealthAutoExport } = await import("../src/lib/wearables/sync");
  const { POST } = await import("../src/app/api/wearables/import/health-auto-export/route");

  let failed = 0;
  function assert(name: string, cond: boolean, detail?: unknown) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name, detail ?? "");
      return;
    }
    console.log("OK  ", name);
  }

  await prisma.wearableConnection.update({
    where: { id: "conn-a" },
    data: {
      isActive: true,
      status: "PENDING",
      healthConsentAt: null,
      healthRevokedAt: null,
      grantedCategories: null,
      healthConsentVersion: null,
      coachConsentAt: null,
      coachRevokedAt: null,
    },
  });
  let foreign = false;
  try {
    await grantOwnConsent({
      userId: "user-b",
      connectionId: "conn-a",
      categories: ["activity"],
    });
  } catch {
    foreign = true;
  }
  assert("foreign grant rejected", foreign);

  const before = await prisma.wearableMeasurement.count({ where: { connectionId: "conn-a" } });
  const token = await issueWearableCredential({ userId: "user-a", connectionId: "conn-a" });
  const denied = await importHealthAutoExport({
    rawToken: token.raw,
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 100,
  });
  const afterDenied = await prisma.wearableMeasurement.count({ where: { connectionId: "conn-a" } });
  assert("missing consent stores nothing", denied.errorCode === "CONSENT" && afterDenied === before);

  await grantOwnConsent({
    userId: "user-a",
    connectionId: "conn-a",
    categories: ["activity", "sleep"],
  });
  const first = await importHealthAutoExport({
    rawToken: token.raw,
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 100,
  });
  const second = await importHealthAutoExport({
    rawToken: token.raw,
    body: { ...steps, data: { metrics: [{ ...steps.data.metrics[0], data: [{ qty: 8600, date: "2024-03-01 14:30:00 -0800", source: "Apple Watch" }] }] } },
    aggregationHeader: "minutes",
    byteLength: 120,
  });
  const stepRows = await prisma.wearableMeasurement.findMany({
    where: { connectionId: "conn-a", deduplicationKey: { contains: "2024-03-01" } },
    select: { value: true },
  });
  const viaRoute = await POST(
    new Request("http://127.0.0.1/api/wearables/import/health-auto-export", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token.raw}`,
        "automation-aggregation": "minutes",
        "content-type": "application/json",
      },
      body: JSON.stringify(steps),
    })
  );
  assert("bearer route accepted", viaRoute.status === 200);
  assert("first import stored", first.created + first.updated === 1);
  assert("retry updates", second.updated === 1 && second.created === 0);
  assert("one corrected row", stepRows.length === 1 && stepRows[0]?.value === 8600);

  const sleepExport = {
    data: {
      metrics: [
        {
          name: "sleep_analysis",
          units: "hr",
          data: [
            {
              date: "2024-04-01 07:00:00 -0800",
              totalSleep: 7,
              core: 4,
              deep: 1,
              rem: 1.5,
              awake: 0.5,
              sleepStart: "2024-03-31 23:00:00 -0800",
              sleepEnd: "2024-04-01 07:00:00 -0800",
              source: "Apple Watch",
            },
          ],
        },
      ],
    },
  };
  const sleepFirst = await importHealthAutoExport({
    rawToken: token.raw,
    body: sleepExport,
    aggregationHeader: "day",
    byteLength: 200,
  });
  const sleepCorrected = {
    ...sleepExport,
    data: {
      metrics: [
        {
          ...sleepExport.data.metrics[0],
          data: [
            {
              ...sleepExport.data.metrics[0].data[0],
              deep: 2,
              rem: undefined,
            },
          ],
        },
      ],
    },
  };
  const sleepSecond = await importHealthAutoExport({
    rawToken: token.raw,
    body: sleepCorrected,
    aggregationHeader: "day",
    byteLength: 200,
  });
  const sleepRow = await prisma.wearableSleepSession.findFirst({
    where: { connectionId: "conn-a", startAt: new Date("2024-04-01T07:00:00.000Z") },
    select: { durationSec: true, deepSec: true, remSec: true, lightSec: true },
  });
  assert("sleep import stored", sleepFirst.created + sleepFirst.updated === 1);
  assert("sleep correction replaces removed phases", sleepSecond.updated === 1 && sleepSecond.created === 0);
  assert(
    "corrected sleep keeps total and clears rem",
    sleepRow?.durationSec === 25200 && sleepRow.deepSec === 7200 && sleepRow.remSec == null && sleepRow.lightSec === 14400
  );

  const connected = await prisma.wearableConnection.findUnique({
    where: { id: "conn-a" },
    select: { status: true, lastSyncAt: true },
  });
  assert("connected after real import", connected?.status === "CONNECTED" && connected.lastSyncAt != null);
  const lastSync = connected?.lastSyncAt;

  await revokeOwnConsent({ userId: "user-a", connectionId: "conn-a" });
  const blocked = await importHealthAutoExport({
    rawToken: token.raw,
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 100,
  });
  const afterRevoke = await prisma.wearableMeasurement.count({
    where: { connectionId: "conn-a", deduplicationKey: { contains: "2024-03-01" } },
  });
  const still = await prisma.wearableConnection.findUnique({
    where: { id: "conn-a" },
    select: { lastSyncAt: true },
  });
  assert("revoke stores nothing", blocked.errorCode === "CONSENT" && afterRevoke === 1);
  assert("failed import keeps last success", still?.lastSyncAt?.getTime() === lastSync?.getTime());

  const limited = await importHealthAutoExport({
    rawToken: "not-a-token",
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 10,
  });
  assert("bad token rejected", limited.errorCode === "UNAUTHORIZED");
  const tooBig = await importHealthAutoExport({
    rawToken: token.raw,
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 1_000_001,
  });
  const crowded = await importHealthAutoExport({
    rawToken: token.raw,
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 80,
    rateLimit: 1,
  });
  assert("oversized payload rejected", tooBig.errorCode === "PAYLOAD_TOO_LARGE");
  assert("shared rate limit rejected", crowded.errorCode === "RATE_LIMIT");

  const query = await POST(
    new Request("http://127.0.0.1/api/wearables/import/health-auto-export?token=secret", {
      method: "POST",
      body: "{}",
    })
  );
  assert("token query rejected", query.status === 400);

  const logs = await prisma.wearableSyncLog.findMany({
    where: { connectionId: "conn-a" },
    select: { errorMessage: true, errorCode: true },
  });
  assert(
    "logs omit token and payload",
    logs.every((row) => !row.errorMessage?.includes("8500") && !row.errorMessage?.includes(token.raw))
  );

  const { disconnectOwnConnection } = await import("../src/lib/wearables/connection-service");
  const beforeDisconnect = await prisma.wearableMeasurement.count({
    where: { connectionId: "conn-a" },
  });
  await disconnectOwnConnection({ userId: "user-a", connectionId: "conn-a" });
  const afterDisconnect = await importHealthAutoExport({
    rawToken: token.raw,
    body: steps,
    aggregationHeader: "minutes",
    byteLength: 90,
  });
  const kept = await prisma.wearableMeasurement.count({
    where: { connectionId: "conn-a" },
  });
  assert(
    "disconnect stops import and keeps rows",
    afterDisconnect.errorCode === "UNAUTHORIZED" && kept === beforeDisconnect
  );

  if (failed) process.exit(1);
  console.log("\nimport consent tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
