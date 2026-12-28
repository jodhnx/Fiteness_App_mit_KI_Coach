export {};
const url = process.env.DATABASE_URL ?? "";
if (!url.includes("@127.0.0.1:55432/nexform_wearable_test")) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { listDayReadingsForUser } = await import("../src/lib/wearables/repository");
  const { calendarDayInTimeZone, zonedDayRange } = await import("../src/lib/wearables/time");
  const user = await prisma.user.findUnique({
    where: { email: "browser-test@example.test" },
    select: { id: true },
  });
  if (!user) throw new Error("no user");
  const day = calendarDayInTimeZone(new Date(), "Europe/Vienna");
  const range = zonedDayRange(day, "Europe/Vienna");
  const rows = await listDayReadingsForUser({
    userId: user.id,
    metricType: "STEPS",
    from: range.from,
    to: range.to,
    limit: 500,
  });
  console.log(
    JSON.stringify({
      day,
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      count: rows.rows.length,
      hidden: rows.hidden,
      values: rows.rows.map((row) => row.value),
    })
  );
  await prisma.$disconnect();
}

main();
