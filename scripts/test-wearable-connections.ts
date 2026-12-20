/**
 * Connection ownership on the isolated test database only.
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
    createHealthAutoExportConnection,
    listOwnConnections,
    updateOwnConnection,
  } = await import("../src/lib/wearables/connection-service");

  let failed = 0;
  function assert(name: string, cond: boolean) {
    if (!cond) {
      failed += 1;
      console.error("FAIL", name);
      return;
    }
    console.log("OK  ", name);
  }

  const created = await createHealthAutoExportConnection({ userId: "user-b" });
  assert("new connection pending", created.status === "PENDING");
  const again = await createHealthAutoExportConnection({ userId: "user-b" });
  assert("no second connection", again.id === created.id);

  const own = await listOwnConnections("user-b");
  const foreign = await listOwnConnections("user-a");
  assert("owner sees it", own.some((row) => row.id === created.id));
  assert("other user does not", foreign.every((row) => row.id !== created.id));

  await updateOwnConnection({
    userId: "user-b",
    connectionId: created.id,
    displayName: "Mein Export",
  });
  let blocked = false;
  try {
    await updateOwnConnection({
      userId: "user-a",
      connectionId: created.id,
      displayName: "Fremd",
    });
  } catch {
    blocked = true;
  }
  assert("foreign rename rejected", blocked);
  const renamed = await prisma.wearableConnection.findUnique({
    where: { id: created.id },
    select: { displayName: true, status: true },
  });
  assert("name kept for owner", renamed?.displayName === "Mein Export");
  assert("status stays pending", renamed?.status === "PENDING");

  if (failed) process.exit(1);
  console.log("\nconnection tests passed");
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
