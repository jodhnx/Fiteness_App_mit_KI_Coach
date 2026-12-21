import { parseHaeWorkout, parseHaeWorkouts } from "../src/lib/wearables/hae-workouts";
import { googleHealthReadiness, GOOGLE_HEALTH_API_BASE } from "../src/lib/wearables/providers/google-health";
import { wearableSetupStatus } from "../src/lib/wearables/setup-status";

let failed = 0;
function assert(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name);
    return;
  }
  console.log("OK  ", name);
}

const valid = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  name: "Running",
  start: "2024-02-06 07:00:00 -0800",
  end: "2024-02-06 07:30:00 -0800",
  duration: 1800,
  distance: { qty: 3.5, units: "mi" },
  activeEnergyBurned: { qty: 350, units: "kcal" },
  source: { name: "Apple Watch", identifier: "com.apple.health" },
};

const parsed = parseHaeWorkout(valid);
assert("v2 workout parsed", parsed?.type === "RUNNING" && parsed.durationSec === 1800);
assert("miles become meters", parsed?.distanceM != null && Math.abs(parsed.distanceM - 3.5 * 1609.344) < 0.01);
assert("missing id rejected", parseHaeWorkout({ ...valid, id: undefined }) === null);
assert("bad time rejected", parseHaeWorkout({ ...valid, start: "2024-02-06" }) === null);
assert("unknown distance unit rejected", parseHaeWorkout({ ...valid, distance: { qty: 3, units: "furlong" } }) === null);

const batch = parseHaeWorkouts({ data: { workouts: [valid, { name: "Running" }] } });
assert("invalid sibling counted", batch.workouts.length === 1 && batch.invalid === 1);

assert(
  "google stays closed without client",
  googleHealthReadiness({ clientId: null, hasStoredToken: false }).ready === false
);
assert("google base is v4", GOOGLE_HEALTH_API_BASE === "https://health.googleapis.com/v4");
assert(
  "selection is not connected",
  wearableSetupStatus({ status: "PENDING", lastSyncAt: null }).label === "Wartet auf Daten"
);
assert(
  "connected needs stored import",
  wearableSetupStatus({ status: "CONNECTED", lastSyncAt: new Date().toISOString() }).label === "Verbunden"
);

if (failed) process.exit(1);
console.log("\nhae workout contract tests passed");
