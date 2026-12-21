/**
 * Phase-1 wearable foundation. Synthetic values only. No database.
 * Run: npx tsx scripts/test-wearable-foundation.ts
 */
import { combinePolicy, summarizeHeartRate } from "../src/lib/wearables/aggregation";
import { parseMetricLimit } from "../src/lib/wearables/metrics-query";
import { summarizeSleepNights } from "../src/lib/wearables/sleep-summary";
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
  zonedDayRange,
} from "../src/lib/wearables/time";
import { summarizeSummableDay } from "../src/lib/wearables/aggregation";
import { acceptWearableResponse } from "../src/lib/wearables/day-client";
import { buildChartSeries, legacyAscendingWindow, seriesFreshness } from "../src/lib/wearables/series";
import { buildWearableRecoveryReport } from "../src/lib/wearables/recovery-context";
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
throws("unknown timezone", () =>
  calendarDayInTimeZone(new Date("2026-06-01T12:00:00.000Z"), "Not/AZone")
);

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
assert("limit rejects zero and overflow", parseMetricLimit("0") == null && parseMetricLimit("501") == null);
assert("limit default and cap", parseMetricLimit(null) === 100 && parseMetricLimit("500") === 500);

const weighted = summarizeHeartRate([
  { value: 60, aggregationType: "AVERAGE", sampleCount: 1, role: "group-mean" },
  { value: 90, aggregationType: "AVERAGE", sampleCount: 3, role: "group-mean" },
]);
assert("weighted heart mean", weighted.averageBpm === 82.5 && weighted.minBpm == null);
const documented = summarizeHeartRate([
  { value: 72, aggregationType: "AVERAGE", externalSampleId: "stat:mean" },
  { value: 65, aggregationType: "AVERAGE", externalSampleId: "stat:min" },
  { value: 85, aggregationType: "AVERAGE", externalSampleId: "stat:max" },
]);
assert(
  "documented extrema stay out of the average",
  documented.averageBpm === 72 && documented.minBpm === 65 && documented.maxBpm === 85
);
const mixed = summarizeHeartRate([
  { value: 60, aggregationType: "SAMPLE" },
  { value: 90, aggregationType: "DAILY" },
]);
assert(
  "samples are not blended with a daily mean",
  mixed.averageBpm === 60 && mixed.limitation != null
);
assert("missing heart series", summarizeHeartRate([]).averageBpm == null);

const night = summarizeSleepNights([
  {
    kind: "summary",
    startAt: new Date("2026-06-01T21:00:00.000Z"),
    endAt: new Date("2026-06-02T05:00:00.000Z"),
    durationSec: 25200,
    awakeSec: 1800,
    lightSec: 14400,
    deepSec: 5400,
    remSec: 5400,
    unspecifiedSec: null,
    timeZone: "Europe/Vienna",
  },
  {
    kind: "segment",
    startAt: new Date("2026-06-01T22:00:00.000Z"),
    endAt: new Date("2026-06-01T22:30:00.000Z"),
    durationSec: 1800,
    awakeSec: null,
    lightSec: 1800,
    deepSec: null,
    remSec: null,
    unspecifiedSec: null,
    timeZone: "Europe/Vienna",
  },
]);
assert(
  "summary is not added to its segment",
  night.length === 1 && night[0]?.durationSec === 25200 && night[0].wakeDay === "2026-06-02"
);
const overlap = summarizeSleepNights([
  {
    kind: "segment",
    startAt: new Date("2026-06-02T12:00:00.000Z"),
    endAt: new Date("2026-06-02T12:30:00.000Z"),
    durationSec: 1800,
    awakeSec: null,
    lightSec: 1800,
    deepSec: null,
    remSec: null,
    unspecifiedSec: null,
    timeZone: "Europe/Vienna",
  },
  {
    kind: "segment",
    startAt: new Date("2026-06-02T12:15:00.000Z"),
    endAt: new Date("2026-06-02T12:45:00.000Z"),
    durationSec: 1800,
    awakeSec: null,
    lightSec: null,
    deepSec: 1800,
    remSec: null,
    unspecifiedSec: null,
    timeZone: "Europe/Vienna",
  },
]);
assert(
  "overlapping sleep is not doubled",
  overlap[0]?.durationSec === 2700 && overlap[0].lightSec == null
);
const awake = summarizeSleepNights([
  {
    kind: "segment",
    startAt: new Date("2026-06-02T01:00:00.000Z"),
    endAt: new Date("2026-06-02T01:10:00.000Z"),
    durationSec: 600,
    awakeSec: 600,
    lightSec: null,
    deepSec: null,
    remSec: null,
    unspecifiedSec: null,
    timeZone: "Europe/Vienna",
  },
]);
assert("awake is not sleep", awake[0]?.durationSec === 0 && awake[0].awakeSec === 600);
const dst = summarizeSleepNights([
  {
    kind: "summary",
    startAt: new Date("2026-03-28T22:30:00.000Z"),
    endAt: new Date("2026-03-29T05:30:00.000Z"),
    durationSec: 25200,
    awakeSec: null,
    lightSec: null,
    deepSec: null,
    remSec: null,
    unspecifiedSec: null,
    timeZone: "Europe/Vienna",
  },
]);
assert(
  "dst wake day keeps the absolute duration",
  dst[0]?.wakeDay === "2026-03-29" && dst[0].crossesMidnight && dst[0].durationSec === 25200
);
const springDay = zonedDayRange("2026-03-29", "Europe/Vienna");
const autumnDay = zonedDayRange("2026-10-25", "Europe/Vienna");
assert(
  "vienna spring day is 23 hours",
  springDay.from.toISOString() === "2026-03-28T23:00:00.000Z" &&
    autumnDay.from.toISOString() === "2026-10-24T22:00:00.000Z" &&
    springDay.to.getTime() - springDay.from.getTime() < 23 * 60 * 60 * 1000
);
assert(
  "vienna autumn day is 25 hours",
  autumnDay.to.getTime() - autumnDay.from.getTime() > 24 * 60 * 60 * 1000
);
throws("offset is not a timezone", () => zonedDayRange("2026-06-01", "120"));
const agreed = summarizeSummableDay(
  [
    {
      value: 100,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: new Date("2026-06-01T00:00:00.000Z"),
      endAt: null,
    },
    {
      value: 100,
      aggregationType: "DAILY",
      connectionId: "b",
      startAt: new Date("2026-06-01T00:00:00.000Z"),
      endAt: null,
    },
  ],
  { truncated: false }
);
assert("equal sources are not doubled", agreed.value === 100 && agreed.limitation == null);
const conflict = summarizeSummableDay(
  [
    {
      value: 100,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: new Date("2026-06-01T00:00:00.000Z"),
      endAt: null,
    },
    {
      value: 80,
      aggregationType: "DAILY",
      connectionId: "b",
      startAt: new Date("2026-06-01T00:00:00.000Z"),
      endAt: null,
    },
  ],
  { truncated: false }
);
assert("conflicting sources stay empty", conflict.value == null);
const realZero = summarizeSummableDay(
  [
    {
      value: 0,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: new Date("2026-06-01T00:00:00.000Z"),
      endAt: null,
    },
  ],
  { truncated: false }
);
assert("real zero stays zero", realZero.value === 0);
assert(
  "capped day is not a partial sum",
  summarizeSummableDay(
    [
      {
        value: 1,
        aggregationType: "SAMPLE",
        connectionId: "a",
        startAt: new Date("2026-06-01T00:00:00.000Z"),
        endAt: new Date("2026-06-01T00:01:00.000Z"),
      },
    ],
    { truncated: true }
  ).value == null
);
assert("missing day is not zero", summarizeSummableDay([], { truncated: false }).value == null);
assert(
  "stale wearable response is dropped",
  acceptWearableResponse({
    ownerAtStart: "user-a",
    ownerNow: "user-a",
    generationAtStart: 1,
    generationNow: 1,
  }) &&
    !acceptWearableResponse({
      ownerAtStart: "user-a",
      ownerNow: "user-b",
      generationAtStart: 1,
      generationNow: 1,
    })
);

const now = new Date("2026-06-15T12:00:00.000Z");
const oldPoint = { startAt: new Date("2018-06-15T12:00:00.000Z") };
const recent = Array.from({ length: 501 }, (_, index) => ({
  startAt: new Date(Date.UTC(2024, 0, 1 + index, 12)),
}));
const legacy = legacyAscendingWindow([oldPoint, ...recent], now, 500);
assert("five-year window drops the six-year point", legacy.every((row) => row !== oldPoint));
assert(
  "ascending limit drops the newest point",
  legacy.at(-1)?.startAt.toISOString() !== recent.at(-1)?.startAt.toISOString()
);
const full = buildChartSeries({
  metric: "STEPS",
  range: "all",
  timeZone: "Europe/Vienna",
  truncated: false,
  rows: [
    {
      value: 1000,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: oldPoint.startAt,
      endAt: null,
    },
    ...recent.map((row) => ({
      value: 1,
      aggregationType: "DAILY" as const,
      connectionId: "a",
      startAt: row.startAt,
      endAt: null,
    })),
  ],
});
assert(
  "full series keeps the oldest and newest day",
  full.points.some((point) => point.label.startsWith("2018")) &&
    full.points.some((point) => point.label.startsWith("2025"))
);
const dailyOnly = buildChartSeries({
  metric: "STEPS",
  range: "day",
  timeZone: "Europe/Vienna",
  truncated: false,
  rows: [
    {
      value: 4000,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: new Date("2026-06-15T10:00:00.000Z"),
      endAt: null,
    },
  ],
});
assert("a daily total is not split into hours", dailyOnly.points.length === 1 && dailyOnly.resolution === "days");
const leap = buildChartSeries({
  metric: "STEPS",
  range: "week",
  timeZone: "Europe/Vienna",
  truncated: false,
  rows: [
    {
      value: 10,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: new Date("2024-02-29T12:00:00.000Z"),
      endAt: null,
    },
  ],
});
assert("leap day stays on 29 February", leap.points[0]?.label === "2024-02-29");
const heartDay = buildChartSeries({
  metric: "HEART_RATE",
  range: "week",
  timeZone: "Europe/Vienna",
  truncated: false,
  rows: [
    {
      value: 72,
      aggregationType: "AVERAGE",
      connectionId: "a",
      externalSampleId: "stat:mean",
      startAt: new Date("2026-06-15T10:00:00.000Z"),
      endAt: null,
    },
    {
      value: 60,
      aggregationType: "AVERAGE",
      connectionId: "a",
      externalSampleId: "stat:min",
      startAt: new Date("2026-06-15T10:00:00.000Z"),
      endAt: null,
    },
    {
      value: 90,
      aggregationType: "AVERAGE",
      connectionId: "a",
      externalSampleId: "stat:max",
      startAt: new Date("2026-06-15T10:00:00.000Z"),
      endAt: null,
    },
  ],
});
assert("heart chart uses the average, not min or max", heartDay.points.length === 1 && heartDay.points[0]?.value === 72);
const recovery = buildWearableRecoveryReport({
  now: new Date("2026-06-15T12:00:00.000Z"),
  sleepWakeDay: null,
  sleepDurationSec: null,
  steps: null,
  stepsDay: null,
  restingHeartRate: null,
  restingMeasuredAt: null,
  hrvSdnnMs: null,
  hrvRmssdMs: null,
  hrvMeasuredAt: null,
  consented: { sleep: false, activity: false, heart: false },
});
assert("missing wearable recovery is not a score", recovery.score == null && recovery.signals.every((signal) => !signal.available));
assert(
  "fresh measurement stays current",
  seriesFreshness(new Date("2026-06-15T10:00:00.000Z"), new Date("2026-06-15T12:00:00.000Z")) === "current"
);
assert(
  "old measurement is stale",
  seriesFreshness(new Date("2026-06-13T10:00:00.000Z"), new Date("2026-06-15T12:00:00.000Z")) === "stale"
);
const zeroDay = buildChartSeries({
  metric: "STEPS",
  range: "day",
  timeZone: "Europe/Vienna",
  truncated: false,
  rows: [
    {
      value: 0,
      aggregationType: "DAILY",
      connectionId: "a",
      startAt: new Date("2026-06-15T10:00:00.000Z"),
      endAt: null,
    },
  ],
});
assert("measured zero stays a point", zeroDay.points.length === 1 && zeroDay.points[0]?.value === 0);

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nwearable foundation tests passed");
