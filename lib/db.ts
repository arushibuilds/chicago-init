import fs from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { buildSeed } from "./seed";
import type { DB } from "./types";

/**
 * Prototype data store: the whole dataset is one JSON document, created from seed data on first use.
 * - On Netlify (CHI_STORE=blobs, set at build time in next.config.ts): Netlify Blobs, so data persists
 *   across serverless function instances.
 * - Locally: a JSON file in .data/.
 * Swap for Supabase/Postgres per docs/MVP.md; keep the function signatures.
 */
const KEY = "db";
const FILE = process.env.CHI_DB_FILE ?? path.join(process.cwd(), ".data", "db.json");
const useBlobs = process.env.CHI_STORE === "blobs";

const blobStore = () => getStore({ name: "chi-init", consistency: "strong" });

async function load(): Promise<DB | null> {
  if (useBlobs) return (await blobStore().get(KEY, { type: "json" })) as DB | null;
  if (!fs.existsSync(/*turbopackIgnore: true*/ FILE)) return null;
  return JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ FILE, "utf8")) as DB;
}

export async function writeDb(db: DB) {
  if (useBlobs) return blobStore().setJSON(KEY, db);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, FILE);
}

export async function readDb(): Promise<DB> {
  const db = await load();
  if (db) return db;
  const seeded = buildSeed();
  await writeDb(seeded);
  return seeded;
}

/** Read-modify-write. Last write wins; fine for a prototype, not for real traffic. */
export async function updateDb<T>(fn: (db: DB) => T): Promise<T> {
  const db = await readDb();
  const result = fn(db);
  await writeDb(db);
  return result;
}

export async function resetDb() {
  await writeDb(buildSeed());
}
