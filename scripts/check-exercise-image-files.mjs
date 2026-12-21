import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const assigned = JSON.parse(readFileSync(".tmp-catalog/exercise-image-assigned.json", "utf8"));
let missing = 0;
for (const path of Object.values(assigned)) {
  if (!existsSync(join("public", String(path).replace(/^\//, "")))) missing += 1;
}
console.log(JSON.stringify({ assigned: Object.keys(assigned).length, missing }));
