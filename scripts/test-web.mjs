// LIVE test of the Tavily + Claude pipeline with your real keys. Uses credits (~4 Tavily credits per search).
// Run: node --env-file=.env.local scripts/test-web.mjs            (all 3 neighborhoods + 2 profiles)
//      node --env-file=.env.local scripts/test-web.mjs pilsen     (one neighborhood)
// Env: TAVILY_API_KEY, ANTHROPIC_API_KEY, optional CHI_CLAUDE_MODEL (default claude-haiku-5-5), CHI_WEB_BUDGET_MS.
import { buildFeed, buildProfile, liveDeps } from "../lib/web/core.ts";

const HOODS = { "logan-square": "Logan Square", "wicker-park": "Wicker Park", pilsen: "Pilsen" };
const PROFILES = [
  ["Gaslight Coffee Roasters", "Logan Square"],
  ["Pilsen Community Books", "Pilsen"],
  ["Luna Cafe", "Logan Square"], // fictional seed business: should come back found=false, not a made-up profile
];
const only = process.argv[2];
const budget = Number(process.env.CHI_WEB_BUDGET_MS ?? 9000);
const deps = liveDeps({ timeoutMs: budget });
console.log(`model=${deps.model} per-call budget=${budget}ms\n`);

let problems = 0;
const warn = (m) => { problems++; console.log(`   ! ${m}`); };

for (const [id, name] of Object.entries(HOODS)) {
  if (only && only !== id) continue;
  try {
    const f = await buildFeed(name, deps);
    const k = (kind) => f.items.filter((i) => i.kind === kind).length;
    console.log(`FEED ${name}: ${f.items.length} items (events ${k("event")}, deals ${k("deal")}, happy hours ${k("happy_hour")})`);
    console.log(`   time: tavily ${f.timings.tavilyMs}ms + claude ${f.timings.claudeMs}ms = ${f.timings.totalMs}ms`);
    for (const i of f.items) console.log(`   - [${i.kind}] ${i.title} @ ${i.place} | ${i.when} | ${new URL(i.sourceUrl).hostname}`);
    if (f.items.length < 3) warn("fewer than 3 items");
    if (k("event") + k("deal") === 0) warn("no dated events/deals");
    if (f.timings.totalMs > 9000) warn(`slow (${f.timings.totalMs}ms): risky on Netlify; try CHI_CLAUDE_MODEL=claude-haiku-5-5 or rely on cache`);
  } catch (e) {
    warn(`FEED ${name} failed: ${e.message}`);
  }
  console.log();
}

if (!only) {
  for (const [name, hood] of PROFILES) {
    try {
      const p = await buildProfile(name, hood, deps);
      console.log(`PROFILE ${name}: found=${p.found} | ${p.address ?? "-"} | ${p.hours ?? "-"} | laptop=${p.laptopFriendly} | ${p.facts.length} cited facts | ${p.timings.totalMs}ms`);
      if (!p.found) console.log(`   reason: ${p.notFoundReason}`);
      if (name === "Luna Cafe" && p.found) warn("fictional business came back found=true: check for invented facts");
      if (name !== "Luna Cafe" && !p.found) warn("real business not found");
    } catch (e) {
      warn(`PROFILE ${name} failed: ${e.message}`);
    }
  }
}

console.log(`\n${problems ? `${problems} warning(s) above` : "All checks passed"}`);
