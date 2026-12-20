/**
 * Prints only host, port and database name after Next loads env files.
 * Existing process URLs must win. Refuses anything except the local test database.
 */
import { loadEnvConfig } from "@next/env";
import { getRuntimeDatabaseUrl } from "../src/lib/database-url";

loadEnvConfig(process.cwd(), true);

function parts(raw: string) {
  const url = new URL(raw.replace(/^postgresql:/i, "postgres:"));
  return {
    host: url.hostname,
    port: url.port,
    database: url.pathname.replace(/^\//, ""),
  };
}

const database = process.env.DATABASE_URL ?? "";
const direct = process.env.DIRECT_URL ?? "";
const databaseParts = parts(database);
const directParts = parts(direct);
const runtime = parts(getRuntimeDatabaseUrl());
const remote = /supabase|amazonaws|pooler/i.test(`${database} ${direct} ${getRuntimeDatabaseUrl()}`);
const local = (value: { host: string; port: string; database: string }) =>
  value.host === "127.0.0.1" &&
  value.port === "55432" &&
  value.database === "nexform_wearable_test";
const ok = !remote && local(databaseParts) && local(directParts) && local(runtime);
console.log(JSON.stringify({ ok, database: databaseParts, direct: directParts, runtime }));
if (!ok) process.exit(1);
