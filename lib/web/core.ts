/**
 * Chi-init "live from the web": Tavily finds what's happening, Claude turns it into clean, cited items.
 *
 * Self-contained on purpose (only npm imports) so `scripts/test-web.mjs` can run it with plain Node.
 * Every item keeps a sourceUrl that must be one of the URLs Tavily actually returned; anything else is dropped.
 */
import Anthropic from "@anthropic-ai/sdk";
import { tavily } from "@tavily/core";

export type WebItemKind = "event" | "deal" | "happy_hour";

export type WebItem = {
  kind: WebItemKind;
  title: string;
  place: string;
  address: string | null;
  when: string; // human readable, e.g. "Sat Dec 12, 11 AM-4 PM" or "Tue-Fri 5-6 PM"
  startsAt: string | null; // ISO, events/deals only
  endsAt: string | null;
  details: string;
  sourceUrl: string;
};

export type WebFeed = {
  neighborhood: string;
  fetchedAt: string;
  items: WebItem[];
  sources: string[];
  timings: { tavilyMs: number; claudeMs: number; totalMs: number };
  model: string;
};

export type WebProfile = {
  query: string;
  fetchedAt: string;
  found: boolean;
  name: string;
  address: string | null;
  hours: string | null;
  summary: string;
  goodFor: string[];
  laptopFriendly: "yes" | "no" | "unknown";
  happyHour: string | null;
  upcoming: { title: string; when: string; sourceUrl: string }[];
  facts: { fact: string; sourceUrl: string }[];
  notFoundReason: string | null;
  timings: { tavilyMs: number; claudeMs: number; totalMs: number };
  model: string;
};

type SearchHit = { title: string; url: string; content: string; publishedDate?: string };

export type Deps = {
  search: (query: string) => Promise<SearchHit[]>;
  claude: (args: { system: string; user: string; tool: Anthropic.Tool }) => Promise<unknown>;
  model: string;
  now?: Date;
};

export const DEFAULT_MODEL = "claude-haiku-5-5";

/** Real clients. Throws a readable error if a key is missing. */
export function liveDeps(opts: { model?: string; timeoutMs?: number } = {}): Deps {
  const tavilyKey = process.env.TAVILY_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!tavilyKey || !anthropicKey) {
    throw new Error(`Missing ${[!tavilyKey && "TAVILY_API_KEY", !anthropicKey && "ANTHROPIC_API_KEY"].filter(Boolean).join(" and ")}`);
  }
  const model = opts.model ?? process.env.CHI_CLAUDE_MODEL ?? DEFAULT_MODEL;
  const timeoutMs = opts.timeoutMs ?? 9000;
  const tv = tavily({ apiKey: tavilyKey });
  const anthropic = new Anthropic({ apiKey: anthropicKey, maxRetries: 0 });

  return {
    model,
    search: async (query) => {
      const res = await withTimeout(tv.search(query, { searchDepth: "advanced", maxResults: 6 }), timeoutMs, "Tavily search");
      return res.results.map((r) => ({ title: r.title, url: r.url, content: r.content, publishedDate: r.publishedDate }));
    },
    claude: async ({ system, user, tool }) => {
      const msg = await anthropic.messages.create(
        {
          model,
          max_tokens: 3000,
          system,
          messages: [{ role: "user", content: user }],
          tools: [tool],
          tool_choice: { type: "tool", name: tool.name },
        },
        { timeout: timeoutMs },
      );
      const block = msg.content.find((b) => b.type === "tool_use");
      if (!block || block.type !== "tool_use") throw new Error("Claude returned no structured output");
      return block.input;
    },
  };
}

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms))]);
}

// ---------- time helpers (Chicago) ----------

export function chicagoToday(now: Date) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return { label: fmt.format(now), month: parts.month as string, year: parts.year as string };
}

// ---------- feed ----------

export function feedQueries(neighborhood: string, now: Date) {
  const { month, year } = chicagoToday(now);
  // Month + year in the event/deal queries: without them Tavily returns evergreen and stale pages.
  return [
    `${neighborhood} Chicago events this week ${month} ${year}`,
    `${neighborhood} Chicago holiday market pop-up sale ${month} ${year}`,
    `${neighborhood} Chicago happy hour specials`,
  ];
}

const FEED_TOOL: Anthropic.Tool = {
  name: "save_feed",
  description: "Save the cleaned list of local happenings.",
  input_schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            kind: { type: "string", enum: ["event", "deal", "happy_hour"] },
            title: { type: "string" },
            place: { type: "string", description: "Business or venue name" },
            address: { type: ["string", "null"] },
            when: { type: "string", description: "Short human-readable time, e.g. 'Sat Dec 12, 11 AM-4 PM' or 'Tue-Fri 5-6 PM'" },
            startsAt: { type: ["string", "null"], description: "ISO 8601 with Chicago offset (-06:00). Required for event and deal." },
            endsAt: { type: ["string", "null"], description: "ISO 8601 with Chicago offset (-06:00)" },
            details: { type: "string", description: "One sentence: prices, what's on" },
            sourceUrl: { type: "string", description: "Exact URL of the search result this came from" },
          },
          required: ["kind", "title", "place", "address", "when", "startsAt", "endsAt", "details", "sourceUrl"],
        },
      },
    },
    required: ["items"],
  },
};

export async function buildFeed(neighborhood: string, deps: Deps): Promise<WebFeed> {
  const now = deps.now ?? new Date();
  const t0 = Date.now();
  const queries = feedQueries(neighborhood, now);
  const settled = await Promise.allSettled(queries.map((q) => deps.search(q)));
  const hits = dedupe(settled.flatMap((s) => (s.status === "fulfilled" ? s.value : [])));
  if (hits.length === 0) {
    const firstError = settled.find((s) => s.status === "rejected") as PromiseRejectedResult | undefined;
    throw new Error(firstError ? String(firstError.reason?.message ?? firstError.reason) : "Tavily returned no results");
  }
  const t1 = Date.now();

  const { label } = chicagoToday(now);
  const system = [
    `You clean up web search results for Chi-init, a guide to independent local businesses in Chicago.`,
    `It is now ${label} in Chicago.`,
    `Return only things that are in or right next to ${neighborhood}, Chicago. Aggregator pages often list other neighborhoods: drop those rows.`,
    `kind=event or deal: include only if the source states a specific date that is today or within the next 14 days. Drop anything past, undated, or from a previous year. Give startsAt (and endsAt if known) in ISO 8601 with -06:00.`,
    `kind=happy_hour: recurring specials; startsAt/endsAt null; 'when' has days and hours.`,
    `Prefer independent, local businesses. Skip national chains.`,
    `Never invent details. sourceUrl must be copied exactly from the result it came from. Up to 12 items, events and deals first.`,
  ].join("\n");
  const user = `Search results:\n\n${formatHits(hits)}`;

  const raw = await deps.claude({ system, user, tool: FEED_TOOL });
  const t2 = Date.now();
  const allowed = new Set(hits.map((h) => h.url));
  const items = validateFeedItems(raw, allowed, now);

  return {
    neighborhood,
    fetchedAt: now.toISOString(),
    items,
    sources: [...new Set(items.map((i) => i.sourceUrl))],
    timings: { tavilyMs: t1 - t0, claudeMs: t2 - t1, totalMs: t2 - t0 },
    model: deps.model,
  };
}

export function validateFeedItems(raw: unknown, allowedUrls: Set<string>, now: Date): WebItem[] {
  const list = (raw as { items?: unknown })?.items;
  if (!Array.isArray(list)) return [];
  const out: WebItem[] = [];
  const horizon = now.getTime() + 14 * 86400000;
  for (const r of list as Record<string, unknown>[]) {
    if (!r || typeof r !== "object") continue;
    const kind = r.kind;
    if (kind !== "event" && kind !== "deal" && kind !== "happy_hour") continue;
    const title = str(r.title);
    const place = str(r.place);
    const sourceUrl = str(r.sourceUrl);
    if (!title || !place || !sourceUrl || !allowedUrls.has(sourceUrl)) continue; // no hallucinated links
    const startsAt = isoOrNull(r.startsAt);
    const endsAt = isoOrNull(r.endsAt);
    if (kind !== "happy_hour") {
      if (!startsAt && !endsAt) continue; // undated
      const end = endsAt ? Date.parse(endsAt) : Date.parse(startsAt!) + 6 * 3600000;
      if (end < now.getTime()) continue; // already over
      if (startsAt && Date.parse(startsAt) > horizon) continue; // too far out
    }
    out.push({
      kind,
      title,
      place,
      address: str(r.address) || null,
      when: str(r.when) || "See source",
      startsAt: kind === "happy_hour" ? null : startsAt,
      endsAt: kind === "happy_hour" ? null : endsAt,
      details: str(r.details),
      sourceUrl,
    });
  }
  const order = { event: 0, deal: 1, happy_hour: 2 } as const;
  return out.sort((a, b) => order[a.kind] - order[b.kind] || (a.startsAt ?? "").localeCompare(b.startsAt ?? "")).slice(0, 12);
}

// ---------- business profile ----------

const PROFILE_TOOL: Anthropic.Tool = {
  name: "save_profile",
  description: "Save a profile of one local business, built only from the search results.",
  input_schema: {
    type: "object",
    properties: {
      found: { type: "boolean", description: "False if the results are not clearly about this business in Chicago" },
      name: { type: "string" },
      address: { type: ["string", "null"] },
      hours: { type: ["string", "null"], description: "Most recent hours found; prefer sources checked most recently" },
      summary: { type: "string", description: "Two sentences: what it is and the vibe" },
      goodFor: { type: "array", items: { type: "string" }, description: "e.g. working on a laptop, groups, date night" },
      laptopFriendly: { type: "string", enum: ["yes", "no", "unknown"] },
      happyHour: { type: ["string", "null"] },
      upcoming: {
        type: "array",
        items: {
          type: "object",
          properties: { title: { type: "string" }, when: { type: "string" }, sourceUrl: { type: "string" } },
          required: ["title", "when", "sourceUrl"],
        },
      },
      facts: {
        type: "array",
        description: "3-6 key facts, each with the exact URL it came from",
        items: {
          type: "object",
          properties: { fact: { type: "string" }, sourceUrl: { type: "string" } },
          required: ["fact", "sourceUrl"],
        },
      },
      notFoundReason: { type: ["string", "null"] },
    },
    required: ["found", "name", "address", "hours", "summary", "goodFor", "laptopFriendly", "happyHour", "upcoming", "facts", "notFoundReason"],
  },
};

export async function buildProfile(name: string, neighborhood: string | null, deps: Deps): Promise<WebProfile> {
  const now = deps.now ?? new Date();
  const t0 = Date.now();
  const where = neighborhood ? `${neighborhood} Chicago` : "Chicago";
  const queries = [`${name} ${where} hours address`, `${name} ${where} seating wifi happy hour events`];
  const settled = await Promise.allSettled(queries.map((q) => deps.search(q)));
  const hits = dedupe(settled.flatMap((s) => (s.status === "fulfilled" ? s.value : [])));
  const t1 = Date.now();

  const base = { query: name, fetchedAt: now.toISOString(), model: deps.model };
  if (hits.length === 0) {
    return { ...base, ...emptyProfile(name, "No web results found."), timings: { tavilyMs: t1 - t0, claudeMs: 0, totalMs: t1 - t0 } };
  }

  const system = [
    `You build a short, factual profile of one local business for Chi-init, using only the search results given.`,
    `It is now ${chicagoToday(now).label} in Chicago. The business is "${name}" in ${where}.`,
    `If the results are not clearly about this exact business, set found=false and explain in notFoundReason.`,
    `When sources disagree (e.g. hours), use the most recently checked/published one.`,
    `upcoming: only dated events today or later. Every fact and event needs a sourceUrl copied exactly from a result.`,
  ].join("\n");
  const raw = (await deps.claude({ system, user: `Search results:\n\n${formatHits(hits)}`, tool: PROFILE_TOOL })) as Record<string, unknown>;
  const t2 = Date.now();
  const allowed = new Set(hits.map((h) => h.url));
  const cited = <T extends { sourceUrl: string }>(xs: unknown) =>
    (Array.isArray(xs) ? (xs as T[]) : []).filter((x) => x && typeof x.sourceUrl === "string" && allowed.has(x.sourceUrl));

  const facts = cited<{ fact: string; sourceUrl: string }>(raw.facts).filter((f) => str(f.fact));
  const found = raw.found === true && facts.length > 0;
  return {
    ...base,
    found,
    name: str(raw.name) || name,
    address: str(raw.address) || null,
    hours: str(raw.hours) || null,
    summary: str(raw.summary),
    goodFor: Array.isArray(raw.goodFor) ? (raw.goodFor as unknown[]).map(str).filter(Boolean).slice(0, 6) : [],
    laptopFriendly: raw.laptopFriendly === "yes" || raw.laptopFriendly === "no" ? raw.laptopFriendly : "unknown",
    happyHour: str(raw.happyHour) || null,
    upcoming: cited<{ title: string; when: string; sourceUrl: string }>(raw.upcoming).slice(0, 5),
    facts: facts.slice(0, 6),
    notFoundReason: found ? null : str(raw.notFoundReason) || "Not enough reliable information found.",
    timings: { tavilyMs: t1 - t0, claudeMs: t2 - t1, totalMs: t2 - t0 },
  };
}

function emptyProfile(name: string, reason: string) {
  return {
    found: false,
    name,
    address: null,
    hours: null,
    summary: "",
    goodFor: [],
    laptopFriendly: "unknown" as const,
    happyHour: null,
    upcoming: [],
    facts: [],
    notFoundReason: reason,
  };
}

// ---------- shared ----------

function dedupe(hits: SearchHit[]) {
  const seen = new Set<string>();
  return hits.filter((h) => h?.url && !seen.has(h.url) && seen.add(h.url));
}

function formatHits(hits: SearchHit[]) {
  return hits
    .slice(0, 18)
    .map((h, i) => `[${i + 1}] ${h.title}\nURL: ${h.url}${h.publishedDate ? `\nPublished: ${h.publishedDate}` : ""}\n${(h.content ?? "").replace(/\s+/g, " ").slice(0, 1200)}`)
    .join("\n\n");
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
function isoOrNull(v: unknown) {
  const s = str(v);
  return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null;
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
