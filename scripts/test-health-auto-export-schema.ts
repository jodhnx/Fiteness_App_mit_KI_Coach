/**
 * Documented Health Auto Export examples only.
 * Run: npx --no-install tsx scripts/test-health-auto-export-schema.ts
 */
import { parseHealthAutoExport } from "../src/lib/wearables/providers/health-auto-export";

let failed = 0;

function assert(name: string, cond: boolean, detail?: string) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name, detail ?? "");
    return;
  }
  console.log("OK  ", name);
}

const steps = parseHealthAutoExport({
  data: {
    metrics: [
      {
        name: "step_count",
        units: "count",
        data: [
          {
            qty: 8500,
            date: "2024-02-06 14:30:00 -0800",
            source: "Apple Watch",
          },
        ],
      },
    ],
  },
});
assert("steps", steps.ok);

const heart = parseHealthAutoExport({
  data: {
    metrics: [
      {
        name: "heart_rate",
        units: "count/min",
        data: [
          {
            date: "2024-02-06 14:30:00 -0800",
            Min: 65,
            Avg: 72,
            Max: 85,
            source: "Apple Watch",
          },
        ],
      },
    ],
  },
});
assert("heart min/avg/max", heart.ok);

const sleep = parseHealthAutoExport({
  data: {
    metrics: [
      {
        name: "sleep_analysis",
        units: "hr",
        data: [
          {
            date: "2024-02-05 23:00:00 -0800",
            qty: 0.5,
            value: "Core",
            source: "Apple Watch",
          },
        ],
      },
    ],
  },
});
assert("sleep segment", sleep.ok);

const bad = parseHealthAutoExport({ metrics: [] });
assert("missing data", !bad.ok);

const nan = parseHealthAutoExport({
  data: {
    metrics: [
      {
        name: "step_count",
        units: "count",
        data: [{ qty: Number.NaN, date: "2024-02-06 14:30:00 -0800" }],
      },
    ],
  },
});
assert("nan rejected", !nan.ok);

const badHeart = parseHealthAutoExport({
  data: {
    metrics: [
      {
        name: "heart_rate",
        units: "count/min",
        data: [{ qty: 70, date: "2024-02-06 14:30:00 -0800" }],
      },
    ],
  },
});
assert("heart without min/avg/max rejected", !badHeart.ok);

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nhealth auto export schema tests passed");
