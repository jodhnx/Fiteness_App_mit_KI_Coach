/**
 * Credential persistence on the isolated test database only.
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
  const {
    issueWearableCredential,
    verifyWearableCredential,
    revokeWearableCredentials,
    rotateWearableCredential,
  } = await import("../src/lib/wearables/credential-store");

  let failed = 0;
  function assert(name: string, cond: boolean) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name);
      return;
    }
    console.log("OK  ", name);
  }

  await prisma.wearableConnection.update({
    where: { id: "conn-a" },
    data: { isActive: true, status: "PENDING" },
  });

  const issued = await issueWearableCredential({
    userId: "user-a",
    connectionId: "conn-a",
  });
  const stored = await prisma.wearableCredential.findFirst({
    where: { connectionId: "conn-a", revokedAt: null },
    select: { tokenHash: true },
  });
  assert("raw not stored", stored?.tokenHash !== issued.raw && !stored?.tokenHash.includes(issued.raw));
  const verified = await verifyWearableCredential(issued.raw);
  assert("verified owner", verified.userId === "user-a" && verified.connectionId === "conn-a");

  let foreign = false;
  try {
    await issueWearableCredential({ userId: "user-b", connectionId: "conn-a" });
  } catch {
    foreign = true;
  }
  assert("foreign issue rejected", foreign);

  await prisma.wearableConnection.update({
    where: { id: "conn-a" },
    data: { isActive: false },
  });
  let inactive = false;
  try {
    await verifyWearableCredential(issued.raw);
  } catch {
    inactive = true;
  }
  assert("inactive rejected", inactive);
  await prisma.wearableConnection.update({
    where: { id: "conn-a" },
    data: { isActive: true },
  });

  const expired = await issueWearableCredential({
    userId: "user-a",
    connectionId: "conn-a",
    expiresAt: new Date(Date.now() - 60_000),
  });
  let expiredRejected = false;
  try {
    await verifyWearableCredential(expired.raw);
  } catch {
    expiredRejected = true;
  }
  assert("expired rejected", expiredRejected);

  const old = issued.raw;
  const rotated = await rotateWearableCredential({
    userId: "user-a",
    connectionId: "conn-a",
  });
  let oldRejected = false;
  try {
    await verifyWearableCredential(old);
  } catch {
    oldRejected = true;
  }
  assert("old token rejected", oldRejected);
  const fresh = await verifyWearableCredential(rotated.raw);
  assert("new token works", fresh.connectionId === "conn-a");

  await revokeWearableCredentials({ userId: "user-a", connectionId: "conn-a" });
  const parallel = await Promise.allSettled([
    verifyWearableCredential(rotated.raw),
    verifyWearableCredential(rotated.raw),
  ]);
  assert(
    "revoked token rejected in parallel",
    parallel.every((result) => result.status === "rejected")
  );

  if (failed) process.exit(1);
  console.log("\ncredential store tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
