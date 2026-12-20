/**
 * Prints only host, port and database name after Next loads env files.
 * Existing process URLs must win. Refuses anything except the local test database.
 */
import { loadEnvConfig } from "@next/env";
import { pathToFileURL } from "node:url";

loadEnvConfig(process.cwd(), true);

function parts(raw) {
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
const remote = /supabase|amazonaws|pooler/i.test(`${database} ${direct}`);
const ok =
  !remote &&
  databaseParts.host === "127.0.0.1" &&
  databaseParts.port === "55432" &&
  databaseParts.database === "nexform_wearable_test" &&
  directParts.host === "127.0.0.1" &&
  directParts.port === "55432" &&
  directParts.database === "nexform_wearable_test";

const { getRuntimeDatabaseUrl } = await import(
  pathToFileURL(`${process.cwd()}/src/lib/database-url.ts`).href
);
const runtime = parts(getRuntimeDatabaseUrl());
const runtimeOk =
  runtime.host === "127.0.0.1" &&
  runtime.port === "55432" &&
  runtime.database === "nexform_wearable_test";

console.log(
  JSON.stringify({
    ok: ok && runtimeOk,
    database: databaseParts,
    direct: directParts,
    runtime,
  })
);
if (!ok || !runtimeOk) process.exit(1);
