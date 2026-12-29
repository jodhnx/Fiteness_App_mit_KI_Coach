import {
  fatigueDropPercent,
  MAX_RECOVERY_HOURS,
  recoverTowardFull,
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
assert("three primary sets stay well above 70%", few >= 80);
assert("three primary sets are not 17%", few !== 17);

const many = 100 - fatigueDropPercent(12, 1);
assert("many sets fatigue more than few sets", many < few);

const secondary = 100 - fatigueDropPercent(3, 0.5);
assert("secondary fatigue is milder than primary", secondary > few);

assert("48h later recovery is full", recoverTowardFull(few, 48, 48) === 100);
assert("max recovery window is 48h", MAX_RECOVERY_HOURS === 48);

const mid = recoverTowardFull(few, 24, 24);
assert("halfway recovery is between start and 100", mid > few && mid < 100);

if (process.exitCode) {
  console.error("recovery estimate tests failed");
} else {
  console.log("recovery estimate tests passed");
}
