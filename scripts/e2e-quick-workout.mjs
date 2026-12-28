/**
 * Quick workout over HTTP: empty start, resume, sets, finish, XP exactly once.
 * Needs the isolated app (scripts/start-local-test-app.mjs) and NEXFORM_BROWSER_PASSWORD.
 */
import { createClient, createReporter } from "./lib/http-client.mjs";

const { check, finish } = createReporter("Quick Workout");
const client = createClient();
const userId = await client.login("browser-test@example.test", process.env.NEXFORM_BROWSER_PASSWORD ?? "");
check("Login", Boolean(userId));
if (!userId) finish();

const SESSIONS = "/api/workouts/sessions";
const start = () =>
  client.request(SESSIONS, { method: "POST", body: { action: "start", name: "Quick Workout" } });
const patch = (id, body) => client.request(`${SESSIONS}/${id}`, { method: "PATCH", body });
const xp = async () => {
  const payload = (await client.request("/api/gamification?refresh=1")).json;
  return payload?.totalXP ?? payload?.summary?.totalXP;
};

const open = await client.request(`${SESSIONS}?active=1`);
if (open.json?.session) await patch(open.json.session.id, { action: "cancel" });

const [first, second] = await Promise.all([start(), start()]);
check("Start ohne Übung", first.status < 300 && Boolean(first.json?.session?.id), first.json);
if (!first.json?.session) finish();
check(
  "Doppelter Start liefert dieselbe Einheit",
  first.json.session.id === second.json?.session?.id,
  [first.json.session.id, second.json]
);
const id = first.json.session.id;
check("Start ist leer", first.json.session.sets.length === 0);

const xpBeforeEmpty = await xp();
const empty = await patch(id, { action: "complete", name: "Leer" });
check("Leeres Training wird verworfen", empty.json?.discarded === true, empty.json);
check("Leeres Training gibt keine XP", (await xp()) === xpBeforeEmpty);

const real = (await start()).json.session.id;
const catalog = await client.request("/api/exercises?limit=2&compact=1&muscle=CHEST");
const [bench, other] = catalog.json.exercises;
const add = (body) =>
  patch(real, { action: "addSet", exerciseLibraryId: bench.id, exerciseName: bench.name, ...body });
const a = await add({ setNumber: 1 });
check("Satz hinzufügen", a.status === 200, a.json);
const b = await add({ setNumber: 2 });
await add({ setNumber: 3, reps: 10, weightKg: 100 });
const w = await add({ setNumber: 4, setKind: "WARMUP" });
check(
  "Satz abschließen",
  (await patch(real, { action: "updateSet", setId: a.json.set.id, reps: 8, weightKg: 60, completed: true })).status === 200
);
await patch(real, { action: "updateSet", setId: b.json.set.id, reps: 6, weightKg: 65, completed: true });
const warm = await patch(real, {
  action: "updateSet",
  setId: w.json.set?.id,
  reps: 10,
  weightKg: 40,
  completed: true,
  setKind: "WARMUP",
});
const warmupStored = warm.json?.set?.setKind === "WARMUP";

const reload = await client.request(`${SESSIONS}/${real}`);
check("Fortsetzen nach Reload", reload.json?.session?.sets?.length === 4, reload.json);
check("Aktive Einheit erkannt", (await client.request(`${SESSIONS}?active=1`)).json?.session?.id === real);

const extra = await patch(real, {
  action: "addSet",
  exerciseLibraryId: other.id,
  exerciseName: other.name,
  setNumber: 1,
});
const removed = await patch(real, {
  action: "deleteExercise",
  exerciseLibraryId: other.id,
  exerciseName: other.name,
});
check("Übung entfernen", extra.status === 200 && removed.status === 200, removed.json);

const before = await xp();
const done = await Promise.all([
  patch(real, { action: "complete", name: "Rechentest" }),
  patch(real, { action: "complete", name: "Rechentest" }),
]);
check("Abschluss", done.every((row) => row.status === 200), done.map((row) => row.json?.error));
check("Genau ein Abschluss zählt", done.filter((row) => row.json?.alreadyCompleted === false).length === 1);
const after = await xp();
await patch(real, { action: "complete", name: "Rechentest" });
await new Promise((resolve) => setTimeout(resolve, 1500));
const settled = await xp();
check("XP steigt", after > before, { before, after });
check("XP bleibt nach erneutem Abschluss gleich", (await xp()) === settled, { after, settled });

const list = await client.request(`${SESSIONS}?limit=5`);
const row = list.json.sessions.find((item) => item.id === real);
check(
  warmupStored ? "Volumen 870 kg ohne Aufwärm- und offenen Satz" : "Volumen (Satzart ohne Migration nicht speicherbar)",
  warmupStored ? row?.volumeKg === 870 : row?.volumeKg === 1270,
  row
);
console.log("INFO Satzart gespeichert:", warmupStored);
finish();
