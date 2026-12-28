export {};

const url = process.env.DATABASE_URL ?? "";
if (
  process.env.ALLOW_LOCAL_DATABASE !== "true" ||
  !url.includes("@127.0.0.1:55432/nexform_wearable_test")
) {
  console.error("REFUSED");
  process.exit(1);
}

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { loadWearableDaySnapshot } = await import("../src/lib/wearables/day-snapshot");
  const { rollupWearableDay } = await import("../src/lib/wearables/rollup-daily");
  const { loadExtendedHealthDashboard } = await import("../src/lib/health/health-dashboard");
  const { calendarDayInTimeZone, zonedDayRange } = await import("../src/lib/wearables/time");

  const user = await prisma.user.findUnique({
    where: { email: "browser-test@example.test" },
    select: { id: true },
  });
  if (!user) {
    console.error("missing test user");
    process.exit(1);
  }

  const connection = await prisma.wearableConnection.upsert({
    where: { userId_provider: { userId: user.id, provider: "HEALTH_AUTO_EXPORT" } },
    create: {
      userId: user.id,
      provider: "HEALTH_AUTO_EXPORT",
      status: "CONNECTED",
      isActive: true,
      healthConsentAt: new Date(),
      grantedCategories: "activity,heart,sleep",
      lastSyncAt: new Date(),
    },
    update: {
      status: "CONNECTED",
      isActive: true,
      healthConsentAt: new Date(),
      healthRevokedAt: null,
      grantedCategories: "activity,heart,sleep",
      lastSyncAt: new Date(),
    },
  });

  const day = calendarDayInTimeZone(new Date(), "Europe/Vienna");
  const range = zonedDayRange(day, "Europe/Vienna");
  const startAt = new Date(range.from.getTime() + 8 * 60 * 60 * 1000);
  const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
  await prisma.wearableMeasurement.upsert({
    where: {
      connectionId_deduplicationKey: {
        connectionId: connection.id,
        deduplicationKey: `test-steps-${day}`,
      },
    },
    create: {
      userId: user.id,
      connectionId: connection.id,
      metricType: "STEPS",
      value: 4321,
      unit: "count",
      startAt,
      endAt,
      source: "APPLE_HEALTH",
      aggregationType: "DAILY",
      deduplicationKey: `test-steps-${day}`,
      sourceTimezone: "Europe/Vienna",
    },
    update: { value: 4321, startAt, endAt },
  });

  const snapshot = await loadWearableDaySnapshot(user.id);
  await rollupWearableDay(user.id, snapshot);
  const dashboard = await loadExtendedHealthDashboard(user.id);
  const ok =
    snapshot.metrics.STEPS.value === 4321 &&
    dashboard.today.steps === 4321 &&
    dashboard.diagnostics?.connected === true &&
    dashboard.today.recoveryScore == null;
  console.log(
    JSON.stringify({
      day: snapshot.day,
      steps: snapshot.metrics.STEPS.value,
      dashboardSteps: dashboard.today.steps,
      connected: dashboard.diagnostics?.connected ?? false,
      recovery: dashboard.today.recoveryScore,
      ok,
    })
  );
  await prisma.$disconnect();
  if (!ok) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "test failed");
  process.exit(1);
});
