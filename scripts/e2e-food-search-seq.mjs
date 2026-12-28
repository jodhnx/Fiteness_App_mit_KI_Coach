import { createClient, createReporter } from "./lib/http-client.mjs";

const { check, finish } = createReporter("Food-Search");
const client = createClient();
const userId = await client.login("browser-test@example.test", process.env.NEXFORM_BROWSER_PASSWORD ?? "");
check("Login", Boolean(userId));
if (!userId) finish();

const queries = ["Milch", "Banane", "Topfen", "Reis", "Milch"];
for (const q of queries) {
  const res = await client.request(`/api/food/search?q=${encodeURIComponent(q)}&phase=fast`);
  const count = Array.isArray(res.json?.products) ? res.json.products.length : 0;
  check(`${q} liefert Treffer`, res.status === 200 && count > 0, { status: res.status, count, error: res.json?.error });
}

const empty = await client.request("/api/food/search?q=zzzznotfood999&phase=fast");
check("Ungültiger Begriff bleibt stabil", empty.status === 200, empty.json?.error);
const again = await client.request("/api/food/search?q=Milch&phase=fast");
check("Danach wieder Milch", again.status === 200 && (again.json?.products?.length ?? 0) > 0, again.json?.error);

finish();
