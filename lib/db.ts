import fs from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed";
import type { DB } from "./types";

/**
 * Prototype data store: one JSON file, created from seed data on first use.
 * Swap for Supabase/Postgres per docs/MVP.md; keep the function signatures.
 */
const FILE = process.env.CHI_DB_FILE ?? path.join(process.cwd(), ".data", "db.json");

export function readDb(): DB {
  if (!fs.existsSync(/*turbopackIgnore: true*/ FILE)) resetDb();
  return JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ FILE, "utf8")) as DB;
}

export function writeDb(db: DB) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE);
}

export function updateDb<T>(fn: (db: DB) => T): T {
  const db = readDb();
  const result = fn(db);
  writeDb(db);
  return result;
}

export function resetDb() {
  writeDb(buildSeed());
}
