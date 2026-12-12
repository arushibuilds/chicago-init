// Resets demo data: deletes the local JSON store; the app reseeds it on next request.
import fs from "node:fs";
import path from "node:path";
const file = process.env.CHI_DB_FILE ?? path.join(process.cwd(), ".data", "db.json");
fs.rmSync(file, { force: true });
console.log(`Demo data reset (${path.relative(process.cwd(), file)} will be recreated on next request).`);
