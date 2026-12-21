/** Starts the isolated app on localhost:3456. Does not print secrets. */
import { spawn, execFileSync } from "node:child_process";

const password = execFileSync("docker", ["exec", "nexform-wearable-test", "printenv", "POSTGRES_PASSWORD"], { encoding: "utf8" }).trim();
const user = execFileSync("docker", ["exec", "nexform-wearable-test", "printenv", "POSTGRES_USER"], { encoding: "utf8" }).trim();
const database = execFileSync("docker", ["exec", "nexform-wearable-test", "printenv", "POSTGRES_DB"], { encoding: "utf8" }).trim();
if (user !== "nexform_test" || database !== "nexform_wearable_test" || !password) {
  console.error("REFUSED");
  process.exit(1);
}
const url = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:55432/nexform_wearable_test`;
const child = spawn("npx", ["--no-install", "next", "dev", "--hostname", "localhost", "--port", "3456"], {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    ALLOW_LOCAL_DATABASE: "true",
    DATABASE_URL: url,
    DIRECT_URL: url,
    NEXTAUTH_URL: "http://localhost:3456",
    AUTH_URL: "http://localhost:3456",
  },
});
child.on("exit", (code) => process.exit(code ?? 1));
