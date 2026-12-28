/**
 * Isolated HTTP checks for premium update flows.
 * Needs localhost test app and NEXFORM_BROWSER_PASSWORD.
 */
import { createClient, createReporter } from "./lib/http-client.mjs";

const { check, finish } = createReporter("Premium-Flows");
const client = createClient();
const userId = await client.login("browser-test@example.test", process.env.NEXFORM_BROWSER_PASSWORD ?? "");
check("Login", Boolean(userId));
if (!userId) finish();

const page1 = await client.request("/api/exercises?limit=40&offset=0&compact=1");
const page2 = await client.request("/api/exercises?limit=40&offset=40&compact=1");
const ids1 = (page1.json?.exercises ?? []).map((row) => row.id);
const ids2 = (page2.json?.exercises ?? []).map((row) => row.id);
check("Übungenseite 1", page1.status === 200 && ids1.length > 0, page1.json?.error);
check("Übungenseite 2 lädt weitere IDs", ids2.length > 0 && ids2.every((id) => !ids1.includes(id)), {
  first: ids1.length,
  second: ids2.length,
});
check("Katalog größer als 80", (page1.json?.libraryCount ?? 0) > 80 || (page1.json?.total ?? 0) > 80, {
  libraryCount: page1.json?.libraryCount,
  total: page1.json?.total,
});

const searchA = await client.request("/api/food/search?q=Milch&phase=fast");
const searchB = await client.request("/api/food/search?q=Banane&phase=fast");
const searchC = await client.request("/api/food/search?q=Topfen&phase=fast");
check("Lebensmittelsuche Milch", searchA.status === 200, searchA.json?.error);
check("Lebensmittelsuche Banane", searchB.status === 200, searchB.json?.error);
check("Lebensmittelsuche Topfen", searchC.status === 200, searchC.json?.error);

const reset = await fetch("http://localhost:3456/api/reset-password", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "nobody-reset@example.test" }),
});
const resetJson = await reset.json();
check("Reset antwortet neutral", reset.status === 200 && typeof resetJson.message === "string", resetJson);
check("Reset gibt keinen Link zurück", !JSON.stringify(resetJson).includes("token="), resetJson);

const missions = await client.request("/api/gamification/weekly-missions");
check("Wochenmissionen", missions.status === 200 && Array.isArray(missions.json?.missions), missions.json);

const journey = await client.request("/api/workouts/journey");
check("Journey ladbar", journey.status === 200 && journey.json?.journey, journey.json?.error);

finish();
