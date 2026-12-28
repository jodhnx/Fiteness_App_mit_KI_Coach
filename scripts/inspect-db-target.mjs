import fs from "node:fs";

function readUrl(file) {
  if (!fs.existsSync(file)) return null;
  const line = fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith("DATABASE_URL="));
  if (!line) return null;
  return line.slice("DATABASE_URL=".length).replace(/^["']|["']$/g, "");
}

const raw = readUrl(".env.local") ?? readUrl(".env");
if (!raw) {
  console.log(JSON.stringify({ status: "NO_DATABASE_URL" }));
  process.exit(0);
}
try {
  const u = new URL(raw);
  console.log(
    JSON.stringify({
      host: u.hostname,
      port: u.port || "5432",
      db: u.pathname.replace(/^\//, "").split("?")[0],
      protocol: u.protocol,
    })
  );
} catch {
  console.log(JSON.stringify({ status: "PARSE_FAIL" }));
}
