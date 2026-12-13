/**
 * Phase-1 wearable foundation. Synthetic values only. No database.
 * Run: npx tsx scripts/test-wearable-foundation.ts
 */
import { combinePolicy } from "../src/lib/wearables/aggregation";
import {
  buildDeduplicationKey,
  classifyImport,
  intervalsOverlap,
} from "../src/lib/wearables/deduplication";
import { normalizeMeasurement } from "../src/lib/wearables/normalization";
import {
  initialConnectionStatus,
  resolveConnectionStatus,
} from "../src/lib/wearables/status";
import {
  calendarDayInTimeZone,
  localCalendarRange,
  sleepInterval,
} from "../src/lib/wearables/time";
import { toStandardUnit, UnitConversionError } from "../src/lib/wearables/units";

let failed = 0;

function assert(name: string, cond: boolean, detail?: unknown) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
    return;
  }
  console.log("OK  ", name);
}

function throws(name: string, fn: () => unknown) {
  try {
    fn();
    failed += 1;
    console.error("FAIL", name, "expected throw");
  } catch (e) {
    assert(name, e instanceof UnitConversionError || e instanceof Error);
  }
}

assert("1 km = 1000 m", toStandardUnit("DISTANCE", 1, "km").value === 1000);
assert("1 h = 3600 s", toStandardUnit("SLEEP_DURATION", 1, "h").value === 3600);
assert("1 min = 60 s", toStandardUnit("EXERCISE_DURATION", 1, "min").value === 60);
const kcal = toStandardUnit("ACTIVE_ENERGY", 4.184, "kJ").value;
assert("4.184 kJ = 1 kcal", Math.abs(kcal - 1) < 1e-9, kcal);
const lb = toStandardUnit("BODY_WEIGHT", 1, "lb").value;
assert("1 lb = 0.45359237 kg", Math.abs(lb - 0.45359237) < 1e-12, lb);
assert("spo2 ratio", toStandardUnit("BLOOD_OXYGEN", 0.98, "ratio").value === 98);
throws("unknown unit", () => toStandardUnit("DISTANCE", 1, "furlong"));
throws("NaN", () => toStandardUnit("STEPS", Number.NaN, "count"));
throws("negative steps", () => toStandardUnit("STEPS", -1, "count"));

const start = new Date("2026-06-01T00:00:00.000Z");
const steps = normalizeMeasurement({
  userId: "user-a",
  connectionId: "conn-a",
  connectionUserId: "user-a",
  metricType: "STEPS",
  value: 2,
  unit: "count",
  startAt: start,
  aggregationType: "DAILY",
  source: "APPLE_HEALTH",
  deviceName: "Amazfit Balance",
});
assert("steps unit", steps.unit === "count" && steps.value === 2);

const hr = normalizeMeasurement({
  userId: "user-a",
  connectionId: "conn-a",
  connectionUserId: "user-a",
  metricType: "HEART_RATE",
  value: 62,
  unit: "bpm",
  startAt: start,
  aggregationType: "SAMPLE",
});
assert("hr sample", hr.metricType === "HEART_RATE" && hr.aggregationType === "SAMPLE");

const sleep = normalizeMeasurement({
  userId: "user-a",
  connectionId: "conn-a",
  connectionUserId: "user-a",
  metricType: "SLEEP_DURATION",
  value: 7.5,
  unit: "h",
  startAt: start,
  aggregationType: "INTERVAL",
});
assert("sleep seconds", sleep.value === 27000 && sleep.unit === "s");

throws("foreign connection", () =>
  normalizeMeasurement({
    userId: "user-b",
    connectionId: "conn-a",
    connectionUserId: "user-a",
    metricType: "STEPS",
    value: 1,
    unit: "count",
    startAt: start,
    aggregationType: "DAILY",
  })
);
throws("rmssd as sdnn", () =>
  normalizeMeasurement({
    userId: "user-a",
    connectionId: "conn-a",
    connectionUserId: "user-a",
    metricType: "HRV_SDNN",
    value: 40,
    unit: "ms rmssd",
    startAt: start,
    aggregationType: "SAMPLE",
  })
);

const key1 = buildDeduplicationKey({
  connectionId: "conn-a",
  metricType: "STEPS",
  aggregationType: "DAILY",
  startAt: start,
  source: "APPLE_HEALTH",
});
const key2 = buildDeduplicationKey({
  connectionId: "conn-a",
  metricType: "STEPS",
  aggregationType: "DAILY",
  startAt: start,
  source: "APPLE_HEALTH",
});
assert("repeat without external id", key1 === key2);
assert(
  "same key updates",
  classifyImport({
    incomingKey: key1,
    existingKey: key2,
    incomingAggregation: "DAILY",
    existingAggregation: "DAILY",
    overlap: true,
  }) === "update"
);

const otherUser = buildDeduplicationKey({
  connectionId: "conn-b",
  metricType: "STEPS",
  aggregationType: "DAILY",
  startAt: start,
  source: "APPLE_HEALTH",
});
assert("users differ by connection", otherUser !== key1);

const otherDevice = buildDeduplicationKey({
  connectionId: "conn-a",
  metricType: "STEPS",
  aggregationType: "DAILY",
  startAt: start,
  source: "APPLE_HEALTH",
  deviceName: "Apple Watch",
});
assert("devices differ", otherDevice !== key1);

const nextDay = buildDeduplicationKey({
  connectionId: "conn-a",
  metricType: "STEPS",
  aggregationType: "DAILY",
  startAt: new Date("2026-06-02T00:00:00.000Z"),
  source: "APPLE_HEALTH",
});
assert("ranges differ", nextDay !== key1);

const withId = buildDeduplicationKey({
  connectionId: "conn-a",
  metricType: "STEPS",
  aggregationType: "SAMPLE",
  startAt: start,
  externalSampleId: "sample-1",
});
assert(
  "external id stable",
  withId ===
    buildDeduplicationKey({
      connectionId: "conn-a",
      metricType: "STEPS",
      aggregationType: "SAMPLE",
      startAt: new Date("2026-01-01T00:00:00.000Z"),
      externalSampleId: "sample-1",
    })
);

assert(
  "overlap not summed",
  classifyImport({
    incomingKey: "other",
    existingKey: null,
    incomingAggregation: "DAILY",
    existingAggregation: "SAMPLE",
    overlap: true,
  }) === "reject-overlap"
);
assert(
  "overlap helper",
  intervalsOverlap(
    new Date("2026-06-01T00:00:00Z"),
    new Date("2026-06-02T00:00:00Z"),
    new Date("2026-06-01T12:00:00Z"),
    new Date("2026-06-01T18:00:00Z")
  )
);

assert(
  "vienna summer day",
  calendarDayInTimeZone(new Date("2026-06-15T22:30:00.000Z"), "Europe/Vienna") ===
    "2026-06-16"
);
assert(
  "vienna winter day",
  calendarDayInTimeZone(new Date("2026-01-15T22:30:00.000Z"), "Europe/Vienna") ===
    "2026-01-15"
);
const spring = calendarDayInTimeZone(
  new Date("2026-03-29T00:30:00.000Z"),
  "Europe/Vienna"
);
assert("dst spring instant", spring === "2026-03-29", spring);
const autumn = calendarDayInTimeZone(
  new Date("2026-10-25T00:30:00.000Z"),
  "Europe/Vienna"
);
assert("dst autumn instant", autumn === "2026-10-25", autumn);

const sleepNight = sleepInterval({
  startAt: new Date("2026-06-01T21:30:00.000Z"),
  endAt: new Date("2026-06-02T05:00:00.000Z"),
  timeZone: "Europe/Vienna",
});
assert("sleep crosses midnight", sleepNight.crossesMidnight && sleepNight.durationSec === 27000);
assert("sleep attributed to wake day", sleepNight.wakeDay === "2026-06-02");

const viennaOffsetSummer = -120;
const range = localCalendarRange("2026-06-01", viennaOffsetSummer);
assert(
  "local range uses nutrition day helper",
  range.from.toISOString() === "2026-05-31T22:00:00.000Z"
);

assert("new connection", initialConnectionStatus() === "NOT_CONFIGURED");
assert(
  "button is not connected",
  resolveConnectionStatus({
    authenticatedTransfer: false,
    disconnected: false,
    syncing: false,
  }) === "NOT_CONFIGURED"
);
assert(
  "validated transfer connects",
  resolveConnectionStatus({
    authenticatedTransfer: true,
    disconnected: false,
    syncing: false,
  }) === "CONNECTED"
);
assert(
  "disconnect sticks",
  resolveConnectionStatus({
    authenticatedTransfer: true,
    disconnected: true,
    syncing: false,
  }) === "DISCONNECTED"
);
assert(
  "error",
  resolveConnectionStatus({
    authenticatedTransfer: false,
    disconnected: false,
    syncing: false,
    errorCode: "PARSE",
  }) === "ERROR"
);
assert(
  "steps+daily and samples prefer daily",
  combinePolicy({ metric: "STEPS", aggregations: ["DAILY", "SAMPLE"] }) ===
    "prefer-daily"
);
assert(
  "heart rate averages",
  combinePolicy({ metric: "HEART_RATE", aggregations: ["SAMPLE"] }) === "average"
);

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nwearable foundation tests passed");
