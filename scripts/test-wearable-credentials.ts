/**
 * Token hashing only. No database.
 * Run: npx --no-install tsx scripts/test-wearable-credentials.ts
 */
import {
  createWearableToken,
  wearableTokenMatches,
} from "../src/lib/wearables/credentials";

let failed = 0;

function assert(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL", name);
    return;
  }
  console.log("OK  ", name);
}

const first = createWearableToken();
const second = createWearableToken();
assert("raw differs from hash", first.raw !== first.hash);
assert("hash is sha256 hex", /^[a-f0-9]{64}$/.test(first.hash));
assert("tokens differ", first.raw !== second.raw && first.hash !== second.hash);
assert("match", wearableTokenMatches(first.raw, first.hash));
assert("reject other", !wearableTokenMatches(second.raw, first.hash));
assert("reject short hash", !wearableTokenMatches(first.raw, "abcd"));

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\ncredential tests passed");
