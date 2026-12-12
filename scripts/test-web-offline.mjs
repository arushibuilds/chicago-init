// Offline tests for lib/web/core.ts: fake Tavily + fake Claude, no keys needed.
// Run: node scripts/test-web-offline.mjs
import assert from "node:assert/strict";
import { buildFeed, buildProfile, feedQueries, validateFeedItems } from "../lib/web/core.ts";

const now = new Date("2026-12-12T19:40:00Z"); // Sat Dec 12, 1:40 PM Chicago
let passed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log(`ok  ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n     ${e.message}`);
    process.exitCode = 1;
  }
};

const hits = [
  { title: "Allevents Pilsen", url: "https://allevents.in/chicago/pilsen", content: "PERREO OBSCURO Sat 12 Dec 2026 9 PM at Simone's" },
  { title: "CAD", url: "https://facebook.com/cad", content: "Holiday Make/Sale Sat Dec 12 11-4" },
  { title: "Happy hours", url: "https://happyhourfriends.com/il/chicago", content: "Pleasant House Pub | Pilsen | Tue-Thu 4-6" },
];
const allowed = new Set(hits.map((h) => h.url));
const item = (o) => ({ kind: "event", title: "T", place: "P", address: null, when: "w", startsAt: null, endsAt: null, details: "", sourceUrl: hits[0].url, ...o });

await test("queries include month and year for events/deals", () => {
  const q = feedQueries("Pilsen", now);
  assert.equal(q.length, 3);
  assert.match(q[0], /December 2026/);
  assert.match(q[1], /December 2026/);
});

await test("drops items whose sourceUrl Tavily never returned", () => {
  const out = validateFeedItems({ items: [item({ startsAt: "2026-12-12T21:00:00-06:00", sourceUrl: "https://made-up.example" })] }, allowed, now);
  assert.equal(out.length, 0);
});

await test("drops past, undated and far-future events; keeps happy hours", () => {
  const out = validateFeedItems(
    {
      items: [
        item({ title: "past", startsAt: "2026-12-05T19:00:00-06:00", endsAt: "2026-12-05T22:00:00-06:00" }),
        item({ title: "undated" }),
        item({ title: "far", startsAt: "2027-02-01T19:00:00-06:00" }),
        item({ title: "tonight", startsAt: "2026-12-12T21:00:00-06:00" }),
        item({ title: "running now", kind: "deal", startsAt: "2026-12-12T11:00:00-06:00", endsAt: "2026-12-12T16:00:00-06:00" }),
        item({ title: "hh", kind: "happy_hour", sourceUrl: hits[2].url }),
      ],
    },
    allowed,
    now,
  );
  assert.deepEqual(out.map((i) => i.title), ["tonight", "running now", "hh"]);
});

await test("survives garbage from the model", () => {
  assert.deepEqual(validateFeedItems(null, allowed, now), []);
  assert.deepEqual(validateFeedItems({ items: "nope" }, allowed, now), []);
  assert.deepEqual(validateFeedItems({ items: [null, 3, { kind: "party" }] }, allowed, now), []);
});

await test("buildFeed: one search fails, the rest still work; prompt has today's date", async () => {
  let call = 0;
  let prompt = "";
  const deps = {
    model: "fake",
    now,
    search: async () => {
      call++;
      if (call === 2) throw new Error("Tavily search timed out");
      return hits;
    },
    claude: async ({ system, user }) => {
      prompt = system + user;
      return { items: [item({ title: "tonight", startsAt: "2026-12-12T21:00:00-06:00" })] };
    },
  };
  const feed = await buildFeed("Pilsen", deps);
  assert.equal(feed.items.length, 1);
  assert.match(prompt, /Saturday, December 12, 2026/);
  assert.match(prompt, /allevents\.in/);
});

await test("buildFeed: all searches fail -> throws so the app falls back to snapshot", async () => {
  const deps = { model: "fake", now, search: async () => { throw new Error("403"); }, claude: async () => ({ items: [] }) };
  await assert.rejects(() => buildFeed("Pilsen", deps), /403/);
});

await test("buildProfile: uncited facts are dropped; no facts means found=false", async () => {
  const deps = {
    model: "fake",
    now,
    search: async () => hits,
    claude: async () => ({ found: true, name: "X", facts: [{ fact: "made up", sourceUrl: "https://nope.example" }], upcoming: [], goodFor: [] }),
  };
  const p = await buildProfile("X", "Pilsen", deps);
  assert.equal(p.found, false);
  assert.equal(p.facts.length, 0);
});

await test("buildProfile: good result passes through with sources", async () => {
  const deps = {
    model: "fake",
    now,
    search: async () => hits,
    claude: async () => ({
      found: true, name: "Pleasant House Pub", address: "Pilsen", hours: null, summary: "Pub.", goodFor: ["groups"],
      laptopFriendly: "no", happyHour: "Tue-Thu 4-6", upcoming: [], notFoundReason: null,
      facts: [{ fact: "Happy hour Tue-Thu 4-6", sourceUrl: hits[2].url }],
    }),
  };
  const p = await buildProfile("Pleasant House Pub", "Pilsen", deps);
  assert.equal(p.found, true);
  assert.equal(p.facts[0].sourceUrl, hits[2].url);
  assert.equal(p.laptopFriendly, "no");
});

await test("buildProfile: no search results -> found=false without calling Claude", async () => {
  let called = false;
  const deps = { model: "fake", now, search: async () => [], claude: async () => { called = true; } };
  const p = await buildProfile("Nowhere Cafe", null, deps);
  assert.equal(p.found, false);
  assert.equal(called, false);
});

console.log(`\n${passed} passed${process.exitCode ? ", some FAILED" : ""}`);
