import fs from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { buildFeed, buildProfile, liveDeps, slug, type WebFeed, type WebProfile } from "./core";
import { SNAPSHOT_FEEDS, SNAPSHOT_PROFILES } from "./snapshot";

export type { WebFeed, WebItem, WebProfile } from "./core";
export { slug } from "./core";

/**
 * Cache for web results. Separate from the app DB (own key/file) so it never touches seeded data.
 * Page loads only read the cache. Live Tavily + Claude calls happen when someone presses Refresh / Build profile.
 */
type Source = "live" | "cache" | "snapshot";
export type Result<T> = { data: T | null; source: Source; error: string | null };

const useBlobs = process.env.CHI_STORE === "blobs";
const FILE = path.join(process.cwd(), ".data", "web-cache.json");
const BUDGET_MS = Number(process.env.CHI_WEB_BUDGET_MS ?? 9000); // Netlify functions may stop at ~10s

async function getCache<T>(key: string): Promise<T | null> {
  try {
    if (useBlobs) return ((await getStore({ name: "chi-init-web" }).get(key, { type: "json" })) as T) ?? null;
    if (!fs.existsSync(/*turbopackIgnore: true*/ FILE)) return null;
    return (JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ FILE, "utf8"))[key] as T) ?? null;
  } catch {
    return null;
  }
}

async function setCache(key: string, value: unknown) {
  if (useBlobs) return getStore({ name: "chi-init-web" }).setJSON(key, value);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const all = fs.existsSync(/*turbopackIgnore: true*/ FILE) ? JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ FILE, "utf8")) : {};
  all[key] = value;
  fs.writeFileSync(FILE, JSON.stringify(all, null, 2));
}

const feedKey = (hoodId: string) => `feed:${hoodId}`;
const profileKey = (name: string) => `profile:${slug(name)}`;

/** Read only: cached live result, else saved snapshot, else nothing. Never calls an API. */
export async function readWebFeed(hoodId: string): Promise<Result<WebFeed>> {
  const cached = await getCache<WebFeed>(feedKey(hoodId));
  if (cached) return { data: dropPast(cached), source: "cache", error: null };
  const snap = SNAPSHOT_FEEDS[hoodId];
  return { data: snap ? dropPast(snap) : null, source: "snapshot", error: null };
}

/** Live: Tavily + Claude. On any failure, falls back to cache/snapshot and reports the error. */
export async function refreshWebFeed(hoodId: string, hoodName: string): Promise<Result<WebFeed>> {
  try {
    const feed = await buildFeed(hoodName, liveDeps({ timeoutMs: BUDGET_MS }));
    if (feed.items.length === 0) throw new Error("Live search found nothing current for this neighborhood");
    await setCache(feedKey(hoodId), feed);
    return { data: feed, source: "live", error: null };
  } catch (e) {
    const fallback = await readWebFeed(hoodId);
    return { ...fallback, error: message(e) };
  }
}

export async function readWebProfile(name: string): Promise<Result<WebProfile>> {
  const cached = await getCache<WebProfile>(profileKey(name));
  if (cached) return { data: cached, source: "cache", error: null };
  const snap = SNAPSHOT_PROFILES[slug(name)];
  return { data: snap ?? null, source: "snapshot", error: null };
}

export async function refreshWebProfile(name: string, hoodName: string | null): Promise<Result<WebProfile>> {
  try {
    const profile = await buildProfile(name, hoodName, liveDeps({ timeoutMs: BUDGET_MS }));
    await setCache(profileKey(name), profile);
    return { data: profile, source: "live", error: null };
  } catch (e) {
    const fallback = await readWebProfile(name);
    return { ...fallback, error: message(e) };
  }
}

function dropPast(feed: WebFeed): WebFeed {
  const now = Date.now();
  return {
    ...feed,
    items: feed.items.filter((i) => {
      if (i.kind === "happy_hour") return true;
      const end = i.endsAt ? Date.parse(i.endsAt) : i.startsAt ? Date.parse(i.startsAt) + 6 * 3600000 : 0;
      return end >= now;
    }),
  };
}

function message(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/credit balance/i.test(m)) return "Claude API account has no credits.";
  if (/401|invalid.*key|authentication/i.test(m)) return "An API key was rejected. Check ANTHROPIC_API_KEY and TAVILY_API_KEY.";
  return m.slice(0, 200);
}
