/**
 * Adapter fixtures copied from the HealthyApps help examples.
 * Run: npx --no-install tsx scripts/test-hae-adapter.ts
 */
import { adaptHealthAutoExport } from "../src/lib/wearables/providers/hae-adapter";

let failed = 0;

function assert(name: string, cond: boolean, detail?: unknown) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
    return;
  }
  console.log("OK  ", name);
}

const steps = adaptHealthAutoExport(
  {
    data: {
      metrics: [
        {
          name: "step_count",
          units: "count",
          data: [{ qty: 8500, date: "2024-02-06 14:30:00 -0800", source: "Apple Watch" }],
        },
      ],
    },
  },
  { summarized: false, grouping: "minute" }
);
assert("steps value", steps.measurements[0]?.value === 8500);
assert("steps unit", steps.measurements[0]?.unit === "count");
assert("steps sample", steps.measurements[0]?.aggregationType === "SAMPLE");
assert(
  "steps utc",
  steps.measurements[0]?.startAt === "2024-02-06T22:30:00.000Z"
);
assert("steps source", steps.measurements[0]?.source === "Apple Watch");

const distance = adaptHealthAutoExport(
  {
    data: {
      metrics: [
        {
          name: "walking_running_distance",
          units: "km",
          data: [{ qty: 1, date: "2024-02-06 14:30:00 -0800" }],
        },
      ],
    },
  },
  { summarized: true, grouping: "day" }
);
assert("km to m", distance.measurements[0]?.value === 1000);
assert("daily aggregate", distance.measurements[0]?.aggregationType === "DAILY");

const heart = adaptHealthAutoExport(
  {
    data: {
      metrics: [
        {
          name: "heart_rate",
          units: "count/min",
          data: [{ date: "2024-02-06 14:30:00 -0800", Min: 65, Avg: 72, Max: 85 }],
        },
      ],
    },
  },
  { summarized: true, grouping: "hour" }
);
const heartMean = heart.measurements.find((row) => row.externalSampleId === "stat:mean");
const heartMin = heart.measurements.find((row) => row.externalSampleId === "stat:min");
const heartMax = heart.measurements.find((row) => row.externalSampleId === "stat:max");
assert("heart keeps avg", heartMean?.value === 72 && heartMean.unit === "bpm");
assert("heart keeps documented extrema", heartMin?.value === 65 && heartMax?.value === 85);
assert("heart extrema are not samples", heartMean?.aggregationType === "AVERAGE");

const sleep = adaptHealthAutoExport(
  {
    data: {
      metrics: [
        {
          name: "sleep_analysis",
          units: "hr",
          data: [
            {
              date: "2024-02-05 23:00:00 -0800",
              start: "2024-02-05 23:00:00 -0800",
              end: "2024-02-05 23:30:00 -0800",
              qty: 0.5,
              value: "Core",
              source: "Apple Watch",
            },
          ],
        },
      ],
    },
  },
  { summarized: false, grouping: "minute" }
);
assert("core seconds", sleep.sleep[0]?.durationSec === 1800);
assert("core is light", sleep.sleep[0]?.lightSec === 1800);
assert("core is a segment", sleep.sleep[0]?.kind === "segment");

const summary = adaptHealthAutoExport(
  {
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
              awake: 1,
              sleepStart: "2024-03-31 23:00:00 -0800",
              sleepEnd: "2024-04-01 07:00:00 -0800",
            },
          ],
        },
      ],
    },
  },
  { summarized: true, grouping: "day" }
);
assert(
  "totalSleep is not the time in bed",
  summary.sleep[0]?.kind === "summary" && summary.sleep[0].durationSec === 25200
);

const unknown = adaptHealthAutoExport(
  {
    data: {
      metrics: [
        {
          name: "blood_pressure",
          units: "mmHg",
          data: [
            {
              date: "2024-02-06 14:30:00 -0800",
              systolic: 120,
              diastolic: 80,
            },
          ],
        },
      ],
    },
  },
  { summarized: false, grouping: "minute" }
);
assert("pressure not invented", unknown.measurements.length === 0);
assert("pressure reported", unknown.failures.length === 1);

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nhae adapter tests passed");
