import {
  fatigueDropPercent,
  formatRemainingRecovery,
  liveRecoveryPercent,
  MAX_RECOVERY_HOURS,
  recoverTowardFull,
  recoveryHoursForDrop,
} from "../src/lib/recovery-shared";

function assert(name: string, ok: boolean) {
  if (!ok) {
    console.error(`FAIL ${name}`);
    process.exitCode = 1;
    return;
  }
  console.log(`PASS ${name}`);
}

const few = 100 - fatigueDropPercent(3, 1);
assert("three primary sets stay well above 70%", few >= 70);
assert("three primary sets are not 17%", few !== 17);

const hardDrop = fatigueDropPercent(13, 1);
const hardStart = 100 - hardDrop;
assert("hard session can drop near 20%", hardStart <= 25);
assert("hard session recovery window is 48h", recoveryHoursForDrop(hardDrop) === 48);

const many = 100 - fatigueDropPercent(12, 1);
assert("many sets fatigue more than few sets", many < few);

const secondary = 100 - fatigueDropPercent(3, 0.5);
assert("secondary fatigue is milder than primary", secondary > few);

assert("48h later recovery is full", recoverTowardFull(hardStart, 48, 48, 48) === 100);
assert("max recovery window is 48h", MAX_RECOVERY_HOURS === 48);

const hours = [0, 6, 12, 24, 36, 48];
const expected = [20, 30, 40, 60, 80, 100];
for (let i = 0; i < hours.length; i++) {
  const live = recoverTowardFull(20, hours[i]!, hours[i]!, 48);
  assert(`hard session at ${hours[i]}h is about ${expected[i]}%`, Math.abs(live - expected[i]!) <= 1);
}

const lastTrainedAt = new Date(Date.now() - 6 * 3_600_000).toISOString();
const computedAt = new Date().toISOString();
assert(
  "live percent uses elapsed time without extra request",
  liveRecoveryPercent(lastTrainedAt, 42, 30, computedAt) === 30
);
assert("remaining label includes minutes", formatRemainingRecovery(90 * 60_000).includes("min"));

if (process.exitCode) {
  console.error("recovery estimate tests failed");
} else {
  console.log("recovery estimate tests passed");
}
