import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync(".tmp-catalog/NEXFORM_DATABASE_EXPORT/01_TRAINING/exercises.json", "utf8"));
let withUrl = 0;
let missing = 0;
const hosts = new Map();
for (const row of rows) {
  if (typeof row.imageUrl === "string" && row.imageUrl.startsWith("https://")) {
    withUrl += 1;
    const host = new URL(row.imageUrl).hostname;
    hosts.set(host, (hosts.get(host) ?? 0) + 1);
  } else missing += 1;
}
console.log(JSON.stringify({ rows: rows.length, withUrl, missing, hosts: Object.fromEntries(hosts) }));
