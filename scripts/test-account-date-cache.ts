/**
 * Account switch, logout wipe, midnight rollover, timezone, invalid cache.
 * Run: npx tsx scripts/test-account-date-cache.ts
 */
import {
  CACHE_OWNER_STORAGE_KEY,
  writePersistentCache,
  readPersistentCache,
  persistentCacheStorageKey,
  PERSISTENT_STALE_GRACE_MS,
} from "../src/lib/persistent-cache";
import {
  bindCacheOwner,
  getCached,
  setCached,
  invalidateCache,
  fetchCached,
} from "../src/lib/client-cache";
import {
  preferCanonicalNutritionDashboard,
  resolveNutritionDashboardForBoot,
} from "../src/lib/nutrition-day-rollover";
import {
  createEmptyNutritionDashboard,
  normalizeNutritionDashboard,
} from "../src/lib/nutrition-defaults";
import { localDayRangeUtc, nutritionDayKey } from "../src/lib/nutrition-day";
import { calendarDayInTimeZone } from "../src/lib/wearables/time";
import { resetBootstrapState } from "../src/lib/app-init";
import { clearAllUserClientState } from "../src/lib/clear-user-client-state";

let passed = 0;
let failed = 0;

function assert(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}`);
  }
}

const mem = new Map<string, string>();
const sessionMem = new Map<string, string>();

function makeStorage(store: Map<string, string>) {
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
}

const localStorageMock = makeStorage(mem);
const sessionStorageMock = makeStorage(sessionMem);

const windowMock = {
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};

(globalThis as unknown as { window: typeof windowMock }).window = windowMock;
(globalThis as unknown as { localStorage: typeof localStorageMock }).localStorage =
  localStorageMock;
(globalThis as unknown as { sessionStorage: typeof sessionStorageMock }).sessionStorage =
  sessionStorageMock;
(globalThis as unknown as { document: { hidden: boolean } }).document = {
  hidden: false,
};

console.log("Account / date / invalid cache tests\n");

{
  mem.clear();
  invalidateCache();
  bindCacheOwner("user-a");
  setCached("home-data", { calorieTarget: 2100, owner: "a" }, 60_000);
  writePersistentCache("home-data", { calorieTarget: 2100, owner: "a" }, 60_000);
  assert(
    "user A cache present",
    getCached<{ owner: string }>("home-data")?.owner === "a"
  );

  const wiped = bindCacheOwner("user-b");
  assert("account switch reports wipe", wiped === true);
  assert("memory empty after switch", getCached("home-data") == null);
  assert(
    "disk empty for user B",
    readPersistentCache("home-data", { allowStale: true }) == null
  );
}

{
  mem.clear();
  sessionMem.clear();
  invalidateCache();
  bindCacheOwner("user-logout");
  setCached("nutrition-dashboard", { remaining: { calories: 900 } }, 60_000);
  writePersistentCache(
    "nutrition-dashboard",
    { remaining: { calories: 900 } },
    60_000
  );
  mem.set("nexform:guest-credentials", JSON.stringify({ email: "x" }));
  clearAllUserClientState();
  resetBootstrapState();
  assert("logout clears memory cache", getCached("nutrition-dashboard") == null);
  assert(
    "logout clears owner",
    localStorageMock.getItem(CACHE_OWNER_STORAGE_KEY) == null
  );
  assert(
    "logout sweeps nexform cache keys",
    [...mem.keys()].every((k) => !k.startsWith("nexform:cache:"))
  );
}

{
  const yesterday = nutritionDayKey(
    new Date(Date.now() - 24 * 60 * 60 * 1000)
  );
  const prev = normalizeNutritionDashboard({
    ...createEmptyNutritionDashboard(),
    date: yesterday,
    profileComplete: true,
    targets: {
      calories: 2400,
      proteinG: 160,
      carbsG: 220,
      fatG: 70,
      fiberG: 0,
      waterTargetMl: 2500,
      nutritionGoal: null,
    },
    consumed: {
      calories: 811,
      proteinG: 40,
      carbsG: 90,
      fatG: 20,
      fiberG: 0,
    },
    water: { consumedMl: 750, targetMl: 2500 },
  });
  const rolled = resolveNutritionDashboardForBoot(prev);
  assert("midnight keeps targets", (rolled?.targets.calories ?? 0) === 2400);
  assert("midnight uses today", rolled?.date === nutritionDayKey());
  assert("midnight resets intake", (rolled?.consumed.calories ?? -1) === 0);
  assert("midnight resets water", (rolled?.water.consumedMl ?? -1) === 0);

  const canonical = preferCanonicalNutritionDashboard(prev, prev);
  assert(
    "canonical does not paint yesterday meals as today",
    canonical.date === nutritionDayKey() && canonical.consumed.calories === 0
  );
}

{
  const cest = localDayRangeUtc("2026-03-29", -120);
  assert(
    "DST start CEST window",
    cest.from.toISOString() === "2026-03-28T22:00:00.000Z"
  );
  const cet = localDayRangeUtc("2026-10-25", -60);
  assert(
    "DST end CET window",
    cet.from.toISOString() === "2026-10-24T23:00:00.000Z"
  );
  assert(
    "Vienna 29.03.2026 after 02:00 is still 29.03",
    calendarDayInTimeZone(
      new Date("2026-03-29T01:30:00.000Z"),
      "Europe/Vienna"
    ) === "2026-03-29"
  );
  assert(
    "Vienna 25.10.2026 00:30 UTC is 25.10",
    calendarDayInTimeZone(
      new Date("2026-10-24T23:30:00.000Z"),
      "Europe/Vienna"
    ) === "2026-10-25"
  );
}

{
  mem.clear();
  localStorageMock.setItem(CACHE_OWNER_STORAGE_KEY, "user-a");
  const key = persistentCacheStorageKey("home-data", "user-a");
  mem.set(key, "{not-json");
  assert(
    "corrupt JSON is ignored",
    readPersistentCache("home-data", { allowStale: true }) == null
  );
  assert("corrupt JSON is removed", mem.get(key) == null);
}

{
  mem.clear();
  localStorageMock.setItem(CACHE_OWNER_STORAGE_KEY, "user-a");
  const key = persistentCacheStorageKey("nutrition-dashboard", "user-a");
  const dead = Date.now() - PERSISTENT_STALE_GRACE_MS - 60_000;
  mem.set(
    key,
    JSON.stringify({
      data: { consumed: { calories: 999 } },
      expires: dead,
      staleUntil: dead + 1000,
    })
  );
  assert(
    "dead cache past staleUntil is ignored",
    readPersistentCache("nutrition-dashboard", { allowStale: true }) == null
  );
}

async function main() {
  invalidateCache();
  bindCacheOwner("dedup-invalid");
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 20));
    return { ok: true };
  };
  await Promise.all([
    fetchCached("invalid-cache-key", fetcher, 60_000),
    fetchCached("invalid-cache-key", fetcher, 60_000),
  ]);
  assert("invalid-cache path still dedupes", calls === 1);

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

void main();
