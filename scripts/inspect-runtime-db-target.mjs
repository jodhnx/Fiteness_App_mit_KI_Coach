const raw = process.env.DATABASE_URL ?? "";
if (!raw) {
  console.log(JSON.stringify({ status: "NO_DATABASE_URL" }));
  process.exit(1);
}
const u = new URL(raw);
console.log(
  JSON.stringify({
    host: u.hostname,
    port: u.port || "5432",
    db: u.pathname.replace(/^\//, "").split("?")[0],
  })
);
