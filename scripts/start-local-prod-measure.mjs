/** Starts the isolated production server on localhost:3457. Does not print secrets. */
import { spawn, execFileSync } from "node:child_process";
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");
const serverJs = join(standalone, "server.js");
if (!existsSync(serverJs)) {
  console.error("missing standalone server");
  process.exit(1);
}
const staticSrc = join(root, ".next", "static");
if (existsSync(staticSrc)) {
  cpSync(staticSrc, join(standalone, ".next", "static"), { recursive: true });
}
const publicSrc = join(root, "public");
if (existsSync(publicSrc)) {
  cpSync(publicSrc, join(standalone, "public"), { recursive: true });
}

const password = execFileSync("docker", ["exec", "nexform-wearable-test", "printenv", "POSTGRES_PASSWORD"], { encoding: "utf8" }).trim();
const user = execFileSync("docker", ["exec", "nexform-wearable-test", "printenv", "POSTGRES_USER"], { encoding: "utf8" }).trim();
const database = execFileSync("docker", ["exec", "nexform-wearable-test", "printenv", "POSTGRES_DB"], { encoding: "utf8" }).trim();
if (user !== "nexform_test" || database !== "nexform_wearable_test" || !password) {
  console.error("REFUSED");
  process.exit(1);
}
const url = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:55432/nexform_wearable_test`;
const child = spawn("node", [".next/standalone/server.js"], {
  stdio: "inherit",
  shell: false,
  env: {
    ...process.env,
    ALLOW_LOCAL_DATABASE: "true",
    DATABASE_URL: url,
    DIRECT_URL: url,
    NEXTAUTH_URL: "http://localhost:3457",
    AUTH_URL: "http://localhost:3457",
    PORT: "3457",
    HOSTNAME: "localhost",
  },
});
child.on("exit", (code) => process.exit(code ?? 1));
