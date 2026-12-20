/**
 * Synthetic consent checks. No database and no health payloads.
 * Run: npx --no-install tsx scripts/test-wearable-consent.ts
 */
import {
  assertWearableConsent,
  categoryForMetric,
  ConsentDeniedError,
  type WearableConsentState,
} from "../src/lib/wearables/consent";

let failed = 0;

function assert(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name);
    return;
  }
  console.log("OK  ", name);
}

const granted: WearableConsentState = {
  status: "CONNECTED",
  healthConsentAt: new Date("2026-06-01T00:00:00Z"),
  healthRevokedAt: null,
  coachConsentAt: new Date("2026-06-02T00:00:00Z"),
  coachRevokedAt: null,
  grantedCategories: ["activity", "heart", "sleep", "body", "workouts"],
};

assertWearableConsent(granted, "import", "activity");
assert("import allowed", true);
assertWearableConsent(granted, "coach", "heart");
assert("coach allowed when separately granted", true);
assert("steps category", categoryForMetric("STEPS") === "activity");
assert("hrv stays heart", categoryForMetric("HRV_RMSSD") === "heart");

function denies(name: string, state: WearableConsentState, purpose: "import" | "display" | "coach", category: WearableConsentState["grantedCategories"][number]) {
  try {
    assertWearableConsent(state, purpose, category);
    failed += 1;
    console.error("FAIL", name, "expected deny");
  } catch (e) {
    assert(name, e instanceof ConsentDeniedError);
  }
}

denies("missing health consent", { ...granted, healthConsentAt: null }, "import", "activity");
denies("revoked health", { ...granted, healthRevokedAt: new Date() }, "display", "sleep");
denies("category missing", { ...granted, grantedCategories: ["activity"] }, "import", "heart");
denies("coach without opt-in", { ...granted, coachConsentAt: null }, "coach", "activity");
denies("coach revoked", { ...granted, coachRevokedAt: new Date() }, "coach", "activity");
denies("disconnected", { ...granted, status: "DISCONNECTED" }, "import", "activity");

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nwearable consent tests passed");
