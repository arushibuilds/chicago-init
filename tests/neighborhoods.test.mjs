// Unit/integration tests for the shared catalog, seed data, migration and entity API.
// Run with npm run test:neighborhoods.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, catalog, initialState, mergeExpansionBusinesses, entity;
before(async () => {
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: "custom" });
  catalog = await server.ssrLoadModule("/src/neighborhoods.ts");
  ({ initialState } = await server.ssrLoadModule("/src/data/initial.ts"));
  ({ mergeExpansionBusinesses } = await server.ssrLoadModule("/src/data/merge-expansion.ts"));
  ({ default: entity } = await server.ssrLoadModule("/netlify/functions/entity.mts"));
});
after(async () => { await server?.close(); });

test("15 unique neighborhoods including all original and expanded names", () => {
  assert.deepEqual([...catalog.NEIGHBORHOODS], [
    "Logan Square", "Wicker Park", "Pilsen", "Hyde Park", "Bronzeville",
    "Chinatown", "Little Village", "Andersonville", "Uptown", "Rogers Park",
    "Albany Park", "West Loop", "Lincoln Park", "South Shore", "Austin",
  ]);
  assert.equal(new Set(catalog.NEIGHBORHOODS).size, 15);
});

test("every added neighborhood has a source-linked place without made-up seat counts", () => {
  const state = initialState();
  for (const name of catalog.EXPANSION_NEIGHBORHOODS) {
    const matches = state.businesses.filter((b) => b.neighborhood === name);
    assert.ok(matches.length > 0, name);
    for (const b of matches) {
      assert.match(b.sourceUrl, /^https:\/\//);
      assert.ok(b.address.includes("Chicago"));
      assert.equal(b.source, "web");
      assert.equal(b.openSeats, null);
      assert.equal(b.maxOccupancy, null);
      assert.equal(b.claimedBy, null);
    }
  }
  assert.ok(state.businesses.some((b) => b.neighborhood === "Pilsen"));
  assert.ok(state.events.some((e) => e.neighborhood === "Logan Square"));
});

test("existing browser data gets expansion profiles without overwriting saved records", () => {
  const seed = initialState();
  const saved = {
    ...seed,
    persona: "owner",
    neighborhood: "Pilsen",
    businesses: seed.businesses.filter((b) => !catalog.isExpansionNeighborhood(b.neighborhood)),
  };
  saved.businesses[0] = { ...saved.businesses[0], claimedBy: "owner", openSeats: 4 };
  const updated = mergeExpansionBusinesses(saved, seed);
  assert.equal(updated.businesses.length, seed.businesses.length);
  assert.deepEqual(updated.businesses.find((b) => b.id === saved.businesses[0].id), saved.businesses[0]);
  assert.equal(updated.persona, "owner");
  assert.equal(updated.neighborhood, "Pilsen");
  assert.equal(updated.deals, saved.deals);
  assert.equal(updated.events, saved.events);
  assert.equal(updated.requests, saved.requests);
  assert.equal(mergeExpansionBusinesses(updated, seed), updated);
});

test("migration avoids duplicate pre-existing app listings", () => {
  const seed = initialState();
  const existing = seed.businesses.find((b) => b.neighborhood === "Hyde Park");
  const local = { ...existing, id: "user-defined-id", claimedBy: "owner", source: "app" };
  const saved = { ...seed, businesses: [...seed.businesses.filter((b) => b.id !== existing.id), local] };
  assert.equal(mergeExpansionBusinesses(saved, seed), saved);
});

test("entity API accepts every neighborhood and rejects unsupported names", async (t) => {
  const oldKey = process.env.TAVILY_API_KEY;
  process.env.TAVILY_API_KEY = "test-key";
  const queries = [];
  t.mock.method(globalThis, "fetch", async (_url, { body }) => {
    queries.push(JSON.parse(body).query);
    return new Response(JSON.stringify({ answer: "Sample profile", results: [] }));
  });
  try {
    for (const neighborhood of catalog.NEIGHBORHOODS) {
      const url = new URL("http://localhost/api/entity");
      url.search = new URLSearchParams({ name: "Example Cafe", neighborhood }).toString();
      assert.equal((await entity(new Request(url))).status, 200, neighborhood);
      assert.ok(queries.at(-1).includes(neighborhood + ", Chicago"));
    }
    assert.equal((await entity(new Request("http://localhost/api/entity?name=Example&neighborhood=Unknown"))).status, 400);
    assert.equal(queries.length, 15);
  } finally {
    if (oldKey === undefined) delete process.env.TAVILY_API_KEY;
    else process.env.TAVILY_API_KEY = oldKey;
  }
});
