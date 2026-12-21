/**
 * Runs a command against the isolated test database only.
 * Does not print connection strings or passwords.
 */
import { spawnSync, execFileSync } from "node:child_process";

const password = execFileSync(
  "docker",
  ["exec", "nexform-wearable-test", "printenv", "POSTGRES_PASSWORD"],
  { encoding: "utf8" }
).trim();
const user = execFileSync(
  "docker",
  ["exec", "nexform-wearable-test", "printenv", "POSTGRES_USER"],
  { encoding: "utf8" }
).trim();
const database = execFileSync(
  "docker",
  ["exec", "nexform-wearable-test", "printenv", "POSTGRES_DB"],
  { encoding: "utf8" }
).trim();

if (user !== "nexform_test" || database !== "nexform_wearable_test" || !password) {
  console.error("REFUSED: unexpected test database identity");
  process.exit(1);
}

const url = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:55432/nexform_wearable_test`;
const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("usage: node scripts/with-local-test-db.mjs <command>...");
  process.exit(1);
}

const result = spawnSync(args[0], args.slice(1), {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    ALLOW_LOCAL_DATABASE: "true",
    DATABASE_URL: url,
    DIRECT_URL: url,
  },
});
process.exit(result.status ?? 1);
