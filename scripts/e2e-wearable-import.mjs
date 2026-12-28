/**
 * Health Auto Export over real HTTP through the middleware. No browser cookie is sent.
 * Needs the isolated app and NEXFORM_BROWSER_PASSWORD. Uses synthetic values only.
 */
import { createClient, createReporter } from "./lib/http-client.mjs";

const { check, finish } = createReporter("Smartwatch-Import");
const IMPORT = "/api/wearables/import/health-auto-export";
const password = process.env.NEXFORM_BROWSER_PASSWORD ?? "";

const phone = createClient();
const upload = (token, body, headers = {}) =>
  phone.request(IMPORT, {
    method: "POST",
    cookies: false,
    body,
    headers: {
      "Content-Type": "application/json",
      "automation-aggregation": "Day",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

const now = new Date();
const ymd = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(now);
const metric = (name, units, data) => ({ data: { metrics: [{ name, units, data }] } });
const steps = (qty) =>
  metric("step_count", "count", [{ qty, date: `${ymd} 00:00:00 +0100`, source: "Zepp" }]);

async function prepare(email) {
  const client = createClient();
  const id = await client.login(email, password);
  if (!id) return null;
  const created = await client.request("/api/wearables/connections", { method: "POST", body: {} });
  const connectionId = created.json.connection.id;
  const issue = () =>
    client.request(`/api/wearables/connections/${connectionId}/token`, {
      method: "POST",
      body: { rotate: true },
    });
  const consent = (body) =>
    client.request("/api/wearables/consent", { method: "POST", body: { connectionId, ...body } });
  const connection = async () =>
    (await client.request("/api/wearables/connections")).json.connections.find((row) => row.id === connectionId);
  return { client, id, connectionId, issue, consent, connection };
}

const a = await prepare("browser-test@example.test");
const b = await prepare("browser-test-b@example.test");
check("Zwei Testkonten", Boolean(a && b && a.id !== b.id));
if (!a || !b) finish();
await a.client.request(`/api/wearables/connections/${a.connectionId}/data`, {
  method: "POST",
  body: { confirm: "LÖSCHEN" },
});

const noToken = await upload(null, steps(1234));
check("Ohne Token 401", noToken.status === 401, noToken.json);
check("Ungültiges Token 401", (await upload("falsch", steps(1234))).status === 401);
check(
  "Andere API-Route bleibt mit Token gesperrt",
  (await phone.request("/api/profile", { cookies: false, headers: { Authorization: "Bearer x" } })).status === 401
);
check("GET auf Import bleibt gesperrt", (await phone.request(IMPORT, { cookies: false })).status === 401);

const token = (await a.issue()).json.token;
await a.consent({ revoke: true });
const noConsent = await upload(token, steps(1234));
check("Ohne Einwilligung 403", noConsent.status === 403, noConsent.json);

await a.consent({ categories: ["activity", "heart", "sleep"] });
const first = await upload(token, steps(1234));
check("Import ohne Browser-Cookie", first.status === 200 && first.json?.created === 1, first.json);
check("Verbunden erst nach Import", (await a.connection())?.status === "CONNECTED");
const again = await upload(token, steps(1234));
check("Identischer Import zählt nicht doppelt", again.status === 200 && again.json?.duplicate === 1, again.json);

const dayValue = async (client) => {
  const res = await client.request(`/api/wearables/day?timeZone=Europe%2FVienna&timezone=Europe%2FVienna&day=${ymd}`);
  return res;
};
const day = await dayValue(a.client);
check("Tageswert 1.234", JSON.stringify(day.json).includes("1234"), day.json);

const corrected = await upload(token, steps(1300));
check("Korrektur aktualisiert", corrected.json?.updated === 1 && corrected.json?.created === 0, corrected.json);
const day2 = JSON.stringify((await dayValue(a.client)).json);
check("Tageswert 1.300", day2.includes("1300") && !day2.includes("1234") && !day2.includes("2534"), day2);

const pulse = metric("heart_rate", "count/min", [
  { date: `${ymd} 08:00:00 +0100`, Min: 60, Avg: 65, Max: 70, source: "Zepp" },
  { date: `${ymd} 09:00:00 +0100`, Min: 80, Avg: 90, Max: 110, source: "Zepp" },
  { date: `${ymd} 10:00:00 +0100`, Avg: 90 },
]);
const heart = await upload(token, pulse, { "automation-aggregation": "Hours" });
check("Jeder Pulszeitpunkt bleibt eigenständig", heart.json?.created === 6, heart.json);
check("Ein defekter Punkt verwirft nicht den Export", heart.status === 200 && heart.json?.invalid === 1, heart.json);

check(
  "Falsche Zeitgruppierung 422",
  (await upload(token, steps(5), { "automation-aggregation": "fortnight" })).status === 422
);
check("Falsches Format 422", (await upload(token, { metrics: [] })).status === 422);
check("Token in URL 400", (await phone.request(`${IMPORT}?token=x`, { method: "POST", cookies: false, body: {} })).status === 400);
const body = await upload(token, metric("weight_body_mass", "kg", [{ qty: 80, date: `${ymd} 07:00:00 +0100` }]));
check("Nicht freigegebene Kategorie 403", body.status === 403, body.json);

const foreign = await dayValue(b.client);
check("Benutzer B sieht keine Werte von A", !JSON.stringify(foreign.json).includes("1300"), foreign.json);
check(
  "Benutzer B kann Verbindung von A nicht löschen",
  (await b.client.request(`/api/wearables/connections/${a.connectionId}/data`, {
    method: "POST",
    body: { confirm: "LÖSCHEN" },
  })).status >= 400
);

const home = await a.client.request(`/api/bootstrap?day=${ymd}&tzOffset=-60`);
check("Home-Daten ladbar", home.status === 200, home.json?.error);
const series = await a.client.request("/api/wearables/series?metric=STEPS&range=week&timeZone=Europe%2FVienna");
check("Diagramm enthält 1.300", JSON.stringify(series.json).includes("1300"), series.json);

const rotated = (await a.issue()).json.token;
check("Altes Token nach Erneuerung ungültig", (await upload(token, steps(9))).status === 401);
check("Neues Token gültig", (await upload(rotated, steps(1300))).status === 200);
await a.client.request(`/api/wearables/connections/${a.connectionId}/disconnect`, { method: "POST" });
check("Widerrufenes Token nach Trennen 401", (await upload(rotated, steps(9))).status === 401);
const kept = await a.client.request(`/api/wearables/series?metric=STEPS&range=week&timeZone=Europe%2FVienna`);
console.log("INFO Daten nach Trennen:", JSON.stringify(kept.json).slice(0, 160));
finish();
