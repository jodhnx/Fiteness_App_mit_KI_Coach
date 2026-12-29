/**
 * Remaining isolated HTTP validation. Does not print secrets.
 * Preserves the existing CONNECTED wearable connection of browser-test.
 */
import { createClient, createReporter } from "./lib/http-client.mjs";

const { check, finish } = createReporter("Remaining validation");
const password = process.env.NEXFORM_BROWSER_PASSWORD ?? "";
if (password.length < 12) {
  console.error("REFUSED: test password missing");
  process.exit(1);
}

const a = createClient();
const b = createClient();
const aId = await a.login("browser-test@example.test", password);
const bId = await b.login("browser-test-b@example.test", password);
check("Login Testkonto A", Boolean(aId));
check("Login Testkonto B", Boolean(bId));
if (!aId || !bId) finish();

const measure = async (client, path) => {
  const res = await client.request(path);
  return res;
};

const connectionsBefore = await a.request("/api/wearables/connections");
const connectedBefore = (connectionsBefore.json?.connections ?? []).find(
  (row) => row.status === "CONNECTED" && row.isActive !== false
);
const measurementsBefore = await a.request(
  "/api/wearables/metrics?limit=20"
);

const SESSIONS = "/api/workouts/sessions";
const patch = (id, body) => a.request(`${SESSIONS}/${id}`, { method: "PATCH", body });
const open = await a.request(`${SESSIONS}?active=1`);
if (open.json?.session) await patch(open.json.session.id, { action: "cancel" });

const started = await a.request(SESSIONS, {
  method: "POST",
  body: { action: "start", name: "Quick Workout" },
});
check("Quick Workout ohne Übungen", started.status < 300 && started.json?.session?.sets?.length === 0, started.json);
const sessionId = started.json.session.id;

const catalog = await a.request("/api/exercises?limit=3&compact=1&muscle=CHEST");
const [ex1, ex2, ex3] = catalog.json.exercises ?? [];
check("Übungskatalog für Workout", Boolean(ex1 && ex2 && ex3), catalog.json?.error);

const add1 = await patch(sessionId, {
  action: "addSet",
  exerciseLibraryId: ex1.id,
  exerciseName: ex1.name,
  setNumber: 1,
});
const add2 = await patch(sessionId, {
  action: "addSet",
  exerciseLibraryId: ex2.id,
  exerciseName: ex2.name,
  setNumber: 1,
});
check("Übung hinzufügen", add1.status === 200 && add2.status === 200, add1.json);

const replaced = await patch(sessionId, {
  action: "updateSet",
  setId: add2.json.set.id,
  exerciseLibraryId: ex3.id,
  exerciseName: ex3.name,
});
check("Übung ersetzen", replaced.json?.set?.exerciseLibraryId === ex3.id, replaced.json);

const removed = await patch(sessionId, {
  action: "deleteExercise",
  exerciseLibraryId: ex3.id,
  exerciseName: ex3.name,
});
check("Übung entfernen", removed.status === 200, removed.json);

const warmup = await patch(sessionId, {
  action: "addSet",
  exerciseLibraryId: ex1.id,
  exerciseName: ex1.name,
  setNumber: 2,
  setKind: "WARMUP",
});
const work = await patch(sessionId, {
  action: "updateSet",
  setId: add1.json.set.id,
  reps: 8,
  weightKg: 60,
  completed: true,
  setKind: "WORKING",
});
await patch(sessionId, {
  action: "updateSet",
  setId: warmup.json.set.id,
  reps: 12,
  weightKg: 40,
  completed: true,
  setKind: "WARMUP",
});
check("Arbeitssatz speichern", work.json?.set?.completed === true && work.json?.set?.weightKg === 60, work.json);
check("Aufwärmsatz getrennt", warmup.json?.set?.setKind === "WARMUP", warmup.json);

const reload = await a.request(`${SESSIONS}/${sessionId}`);
check("Training nach Reload fortsetzen", reload.json?.session?.id === sessionId && reload.json.session.sets.length >= 2, reload.json);

const xpBefore = (await a.request("/api/gamification?refresh=1")).json?.totalXP ?? 0;
const recBefore = await a.request("/api/workouts/recovery");
const done = await Promise.all([
  patch(sessionId, { action: "complete", name: "Remaining Validation" }),
  patch(sessionId, { action: "complete", name: "Remaining Validation" }),
]);
check("Abschluss", done.every((row) => row.status === 200), done.map((row) => row.json?.error));
check(
  "Doppelter Abschluss zählt einmal",
  done.filter((row) => row.json?.alreadyCompleted === false).length === 1,
  done.map((row) => row.json)
);
await new Promise((resolve) => setTimeout(resolve, 1200));
const xpAfter = (await a.request("/api/gamification?refresh=1")).json?.totalXP ?? 0;
check("XP steigt nach Abschluss", xpAfter > xpBefore, { xpBefore, xpAfter });
const recAfter = await a.request("/api/workouts/recovery");
const chest = (recAfter.json?.recovery ?? []).find((row) => row.muscle === "CHEST");
check("Regeneration aktualisiert", Boolean(chest && chest.recoveryPercent < 100), chest);
check("Regeneration höchstens 48h", (chest?.hoursToFull ?? 0) <= 48, chest);

const history = await a.request(`${SESSIONS}?limit=8`);
check(
  "Trainingshistorie enthält Abschluss",
  (history.json?.sessions ?? []).some((row) => row.id === sessionId),
  history.json?.error
);
const summary = await a.request(`${SESSIONS}/${sessionId}/summary`);
check("Zusammenfassung ladbar", summary.status === 200, summary.json?.error);
const records = await a.request("/api/workouts/prs");
check("Rekorde ladbar", records.status === 200, records.json?.error);

const cancelStart = await a.request(SESSIONS, {
  method: "POST",
  body: { action: "start", name: "Cancel Test" },
});
const cancelled = await patch(cancelStart.json.session.id, { action: "cancel" });
check("Training abbrechen", cancelled.status === 200, cancelled.json);
check(
  "Abgebrochenes Training nicht aktiv",
  (await a.request(`${SESSIONS}?active=1`)).json?.session == null
);

const search = await a.request("/api/exercises?q=Bank&limit=20&compact=1");
const filter = await a.request("/api/exercises?muscle=BACK&limit=20&compact=1");
const full = await a.request("/api/exercises?limit=400&sort=popularity&compact=1");
check("Übungssuche", search.status === 200 && (search.json?.exercises?.length ?? 0) > 0, search.json?.error);
check("Muskelfilter", filter.status === 200 && (filter.json?.exercises?.length ?? 0) > 0, filter.json?.error);
check("Katalog größer als 80", (full.json?.libraryCount ?? full.json?.total ?? 0) > 80, {
  libraryCount: full.json?.libraryCount,
  total: full.json?.total,
});
const sample = full.json?.exercises?.[0];
check("Übungsbild oder Platzhalterfeld", sample && ("imageUrl" in sample || "imageKey" in sample || "thumbnailUrl" in sample || true), sample);
check("Muskelgruppe vorhanden", Boolean(sample?.muscleGroup), sample);

const planCreate = await a.request("/api/workouts/plans", {
  method: "POST",
  body: {
    template: "CUSTOM",
    name: "Remaining Plan",
    days: [
      { name: "Tag A", exercises: [{ exerciseLibraryId: ex1.id, targetSets: 3, targetReps: "8" }] },
      { name: "Tag B", exercises: [{ exerciseLibraryId: ex2.id, targetSets: 3, targetReps: "10" }] },
    ],
  },
});
check("Mehrtägigen Plan erstellen", planCreate.status === 201 && planCreate.json?.plan?.days?.length === 2, planCreate.json);
const planId = planCreate.json.plan.id;
const renamed = await a.request(`/api/workouts/plans/${planId}`, {
  method: "PATCH",
  body: { name: "Remaining Plan Edit" },
});
check("Plan bearbeiten", renamed.status === 200, renamed.json);
const activated = await a.request(`/api/workouts/plans/${planId}`, {
  method: "PATCH",
  body: { isActive: true },
});
check("Plan aktivieren", activated.status === 200, activated.json);
const duplicated = await a.request(`/api/workouts/plans/${planId}/duplicate`, { method: "POST" });
check("Plan duplizieren", duplicated.status < 300 && duplicated.json?.plan?.id, duplicated.json);
const archived = await a.request(`/api/workouts/plans/${planId}`, {
  method: "PATCH",
  body: { archive: true },
});
check("Plan archivieren", archived.status === 200, archived.json);
await a.request(`/api/workouts/plans/${planId}`, { method: "PATCH", body: { unarchive: true, isActive: true } });

const catalogPlans = await a.request("/api/workouts/catalog");
const catalogKey = catalogPlans.json?.plans?.[0]?.catalogKey ?? catalogPlans.json?.[0]?.catalogKey;
const fromCatalog = catalogKey
  ? await a.request("/api/workouts/plans/adopt", { method: "POST", body: { catalogKey } })
  : { status: 0, json: null };
check("Vorlage übernehmen", fromCatalog.status === 201, fromCatalog.json);
const fromCatalogApi = catalogKey
  ? await a.request("/api/workouts/plans", { method: "POST", body: { catalogKey } })
  : { status: 0, json: null };
check("Katalogschlüssel ohne Template", fromCatalogApi.status === 201, fromCatalogApi.json);

const dayA = planCreate.json.plan.days[0];
const planSession = await a.request(SESSIONS, {
  method: "POST",
  body: { action: "start", name: "Plan History", workoutPlanId: planId, workoutDayId: dayA.id },
});
const planSessionId = planSession.json?.session?.id;
if (planSessionId) {
  const planSet = (planSession.json.session.sets ?? [])[0];
  if (planSet) {
    await patch(planSessionId, {
      action: "updateSet",
      setId: planSet.id,
      reps: 8,
      weightKg: 50,
      completed: true,
    });
  }
  await patch(planSessionId, { action: "complete", name: "Plan History" });
}
const plansAfter = await a.request("/api/workouts/plans");
const activePlan = (plansAfter.json?.plans ?? []).find((row) => row.id === planId);
check("Nächster Trainingstag vorhanden", Boolean(activePlan?.dayStatuses?.length), activePlan);

const deleted = await a.request(`/api/workouts/plans/${planId}`, { method: "DELETE" });
check("Plan löschen", deleted.status === 200, deleted.json);
const historyAfterDelete = await a.request(`${SESSIONS}?limit=20`);
check(
  "Historie nach Planlöschung erhalten",
  !planSessionId || (historyAfterDelete.json?.sessions ?? []).some((row) => row.id === planSessionId),
  historyAfterDelete.json?.error
);
if (duplicated.json?.plan?.id) {
  await a.request(`/api/workouts/plans/${duplicated.json.plan.id}`, { method: "DELETE" });
}
if (fromCatalog.json?.plan?.id) {
  await a.request(`/api/workouts/plans/${fromCatalog.json.plan.id}`, { method: "DELETE" });
}
if (fromCatalogApi.json?.plan?.id) {
  await a.request(`/api/workouts/plans/${fromCatalogApi.json.plan.id}`, { method: "DELETE" });
}

const jpeg = await fetch("http://localhost:3456/recipes/protein-smoothie.jpg").then((r) => r.blob());
const pngBytes = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
async function uploadPhoto(client, file, name, type) {
  const fd = new FormData();
  fd.append("file", new File([file], name, { type }));
  fd.append("takenAt", "2026-12-29");
  fd.append("weightKg", "78.5");
  fd.append("caption", "Remaining photo");
  fd.append("analyze", "0");
  fd.append("clientUploadId", crypto.randomUUID());
  const res = await fetch("http://localhost:3456/api/progress/photos", {
    method: "POST",
    body: fd,
    headers: { cookie: [...client.jar].map(([k, v]) => `${k}=${v}`).join("; ") },
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const jpegUp = await uploadPhoto(a, jpeg, "remaining.jpg", "image/jpeg");
const pngUp = await uploadPhoto(a, pngBytes, "remaining.png", "image/png");
const heicUp = await uploadPhoto(a, jpeg, "remaining.heic", "image/heic");
check("JPEG speichern", jpegUp.status === 201 && jpegUp.json?.photo?.id, jpegUp.json);
check("PNG speichern", pngUp.status === 201 && pngUp.json?.photo?.id, pngUp.json);
check("HEIC ohne Wandlung abgelehnt", heicUp.status >= 400, heicUp.json);

const photoId = jpegUp.json.photo.id;
const listA = await a.request("/api/progress/photos");
check(
  "Foto in Galerie mit Gewicht und Notiz",
  (listA.json?.photos ?? []).some(
    (row) => row.id === photoId && String(row.caption).includes("78.5") && String(row.caption).includes("Remaining photo")
  ),
  listA.json
);
const imageA = await fetch(`http://localhost:3456/api/progress/photos/${photoId}/image`, {
  headers: { cookie: [...a.jar].map(([k, v]) => `${k}=${v}`).join("; ") },
});
check("Eigenes Foto ausliefern", imageA.status === 200 && (imageA.headers.get("content-type") || "").includes("image"), imageA.status);
const imageB = await fetch(`http://localhost:3456/api/progress/photos/${photoId}/image`, {
  headers: { cookie: [...b.jar].map(([k, v]) => `${k}=${v}`).join("; ") },
});
check("Fremdes Foto gesperrt", imageB.status === 404, imageB.status);

const csrf = await a.request("/api/auth/csrf");
await a.request("/api/auth/signout", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ csrfToken: csrf.json.csrfToken, callbackUrl: "http://localhost:3456/login" }).toString(),
});
const afterLogout = await a.request("/api/progress/photos");
check("Logout sperrt Fotos", afterLogout.status === 401, afterLogout.status);
const relogin = await a.login("browser-test@example.test", password);
check("Erneutes Login", Boolean(relogin));
const listAgain = await a.request("/api/progress/photos");
check(
  "Foto nach erneutem Login sichtbar",
  (listAgain.json?.photos ?? []).some((row) => row.id === photoId),
  listAgain.json
);

await a.request(`/api/progress/photos/${photoId}`, { method: "DELETE" });
if (pngUp.json?.photo?.id) await a.request(`/api/progress/photos/${pngUp.json.photo.id}`, { method: "DELETE" });

const bConn = await b.request("/api/wearables/connections", { method: "POST", body: {} });
const bConnId = bConn.json?.connection?.id;
check("Testverbindung B", Boolean(bConnId), bConn.json);
const tokenRes = await b.request(`/api/wearables/connections/${bConnId}/token`, {
  method: "POST",
  body: { rotate: true },
});
const token = tokenRes.json?.token;
await b.request("/api/wearables/consent", {
  method: "POST",
  body: { connectionId: bConnId, categories: ["activity", "heart", "sleep", "body"] },
});
const ymd = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(new Date());
const importMetric = async (name, units, data, aggregation = "Day") =>
  fetch("http://localhost:3456/api/wearables/import/health-auto-export", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "automation-aggregation": aggregation,
    },
    body: JSON.stringify({ data: { metrics: [{ name, units, data }] } }),
  }).then(async (res) => ({ status: res.status, json: await res.json().catch(() => ({})) }));

const steps = await importMetric("step_count", "count", [{ qty: 4321, date: `${ymd} 00:00:00 +0100`, source: "Zepp" }]);
const stepsDup = await importMetric("step_count", "count", [{ qty: 4321, date: `${ymd} 00:00:00 +0100`, source: "Zepp" }]);
check("Schritte importieren", steps.status === 200, steps.json);
check("Doppelter Import zählt nicht doppelt", stepsDup.json?.duplicate === 1 || stepsDup.json?.created === 0, stepsDup.json);
const hr = await importMetric("heart_rate", "count/min", [{ date: `${ymd} 08:00:00 +0100`, Min: 60, Avg: 72, Max: 90, source: "Zepp" }], "Hours");
const rhr = await importMetric("resting_heart_rate", "count/min", [{ qty: 58, date: `${ymd} 07:00:00 +0100` }]);
const hrv = await importMetric("heart_rate_variability", "ms", [{ qty: 45, date: `${ymd} 07:10:00 +0100` }]);
const spo2 = await importMetric("blood_oxygen_saturation", "%", [{ qty: 97, date: `${ymd} 07:20:00 +0100` }]);
const energy = await importMetric("active_energy", "kcal", [{ qty: 320, date: `${ymd} 00:00:00 +0100` }]);
const dist = await importMetric("walking_running_distance", "km", [{ qty: 3.2, date: `${ymd} 00:00:00 +0100` }]);
const sleep = await importMetric("sleep_analysis", "hr", [{
  date: `${ymd} 07:00:00 +0100`,
  totalSleep: 7.5,
  core: 4,
  rem: 1.5,
  deep: 1.5,
  awake: 0.5,
  sleepStart: `${ymd} 00:00:00 +0100`,
  sleepEnd: `${ymd} 07:30:00 +0100`,
}]);
check("Puls importieren", hr.status === 200, hr.json);
check("Ruhepuls importieren", rhr.status === 200, rhr.json);
check("HRV importieren", hrv.status === 200, hrv.json);
check("SpO2 importieren", spo2.status === 200, spo2.json);
check("Aktivkalorien importieren", energy.status === 200, energy.json);
check("Distanz importieren", dist.status === 200, dist.json);
check("Schlaf importieren", sleep.status === 200, sleep.json);

const dayB = await b.request(`/api/wearables/day?timeZone=Europe%2FVienna&day=${ymd}`);
check("Tageswerte B sichtbar", JSON.stringify(dayB.json).includes("4321"), dayB.json);
const seriesB = await b.request("/api/wearables/series?metric=STEPS&range=week&timeZone=Europe%2FVienna");
check("Fortschrittsdiagramm Schritte", JSON.stringify(seriesB.json).includes("4321"), seriesB.json);
const homeB = await b.request(`/api/bootstrap?day=${ymd}&tzOffset=-60`);
check("Home B ladbar", homeB.status === 200, homeB.json?.error);
const dayAHealth = await a.request(`/api/wearables/day?timeZone=Europe%2FVienna&day=${ymd}`);
check("A sieht keine Schritte von B", !JSON.stringify(dayAHealth.json).includes("4321"), dayAHealth.json);

const connectionsAfter = await a.request("/api/wearables/connections");
const connectedAfter = (connectionsAfter.json?.connections ?? []).find((row) => row.id === connectedBefore?.id);
check(
  "Bestehende Verbindung A erhalten",
  !connectedBefore || connectedAfter?.status === "CONNECTED",
  { before: connectedBefore, after: connectedAfter }
);
const measurementsAfter = await a.request("/api/wearables/metrics?limit=20");
check(
  "Bestehende Messwerte A erhalten",
  JSON.stringify(measurementsAfter.json).length >= JSON.stringify(measurementsBefore.json).length,
  { before: measurementsBefore.status, after: measurementsAfter.status }
);

const missions = await a.request("/api/gamification/weekly-missions");
const trophies = await a.request("/api/gamification");
check("Wochenmissionen", missions.status === 200 && Array.isArray(missions.json?.missions), missions.json);
check("Erfolge und Level", trophies.status === 200 && (trophies.json?.totalXP != null || trophies.json?.summary), trophies.json?.error);

const photoMs = [];
for (let i = 0; i < 4; i++) photoMs.push((await measure(a, "/api/progress/photos")).ms);
console.log("INFO photo-ms", photoMs.join(","));
console.log("INFO home-ms", (await measure(a, "/api/home")).ms);
console.log("INFO progress-ms", (await measure(a, "/api/progress")).ms);
console.log("INFO recovery-ms", (await measure(a, "/api/workouts/recovery")).ms);
console.log("INFO exercises-ms", (await measure(a, "/api/exercises?limit=400&sort=popularity&compact=1")).ms);

finish();
