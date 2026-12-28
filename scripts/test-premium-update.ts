import { sessionCompletedVolume } from "../src/lib/workout-metrics";
import { getLevelFromXP, rankTitleForLevel } from "../src/lib/level-system";
import { DEFAULT_SUPPORT_EMAIL, getSupportEmail } from "../src/lib/support-config";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const volume = sessionCompletedVolume([
  { completed: true, reps: 8, weightKg: 60, setKind: "WORKING" },
  { completed: true, reps: 6, weightKg: 65, setKind: "WORKING" },
  { completed: false, reps: 5, weightKg: 70, setKind: "WORKING" },
  { completed: true, reps: 10, weightKg: 40, setKind: "WARMUP" },
]);
assert(volume === 870, `volume expected 870, got ${volume}`);

assert(rankTitleForLevel(1) === "Rookie", "rank 1");
assert(rankTitleForLevel(10) === "Challenger", "rank 10");
assert(rankTitleForLevel(100) === "NEXFORM Legend", "rank 100");
assert(getLevelFromXP(0).rankTitle === "Rookie", "level info rank");
assert(getSupportEmail() === (process.env.SUPPORT_EMAIL?.trim() || DEFAULT_SUPPORT_EMAIL), "support email");

console.log("premium-update tests ok");
