/**
 * Provider contract only. No invented Health Auto Export payload.
 * Run: npx --no-install tsx scripts/test-wearable-provider-contract.ts
 */
import {
  notImplemented,
  type ProviderMeasurement,
  type ProviderSleep,
  type ProviderWorkout,
  type WearableImporter,
} from "../src/lib/wearables/providers/provider-interface";

let failed = 0;

function assert(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name);
    return;
  }
  console.log("OK  ", name);
}

const hae: WearableImporter = {
  transport: "HEALTH_AUTO_EXPORT",
  implemented: false,
  parse() {
    return notImplemented("HEALTH_AUTO_EXPORT");
  },
};

const parsed = hae.parse({ steps: 100 });
assert("unimplemented hae", parsed.ok === false && parsed.code === "NOT_IMPLEMENTED");
assert("no invented rows", !("measurements" in parsed));

const sample: ProviderMeasurement = {
  metricType: "STEPS",
  value: 10,
  unit: "count",
  startAt: "2026-06-01T00:00:00.000Z",
  endAt: null,
  aggregationType: "DAILY",
  source: "APPLE_HEALTH",
  deviceName: null,
  externalSampleId: null,
  sourceTimezone: "Europe/Vienna",
};
assert("measurement typed", sample.metricType === "STEPS" && sample.unit === "count");

const workout: ProviderWorkout = {
  externalId: null,
  sport: "RUNNING",
  startAt: "2026-06-01T10:00:00.000Z",
  endAt: "2026-06-01T10:30:00.000Z",
  durationSec: 1800,
  distanceM: 5000,
  activeEnergyKcal: null,
  avgHeartRate: null,
  maxHeartRate: null,
  source: null,
  deviceName: null,
};
assert("workout allows missing optional fields", workout.activeEnergyKcal === null);

const sleep: ProviderSleep = {
  kind: "summary",
  externalId: null,
  startAt: "2026-06-01T22:00:00.000Z",
  endAt: "2026-06-02T05:00:00.000Z",
  durationSec: 25200,
  awakeSec: null,
  lightSec: null,
  deepSec: null,
  remSec: null,
  unspecifiedSec: 25200,
  source: "APPLE_HEALTH",
  deviceName: null,
  sourceTimezone: "Europe/Vienna",
};
assert("sleep phases optional", sleep.remSec === null && sleep.durationSec === 25200);

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nprovider contract tests passed");
