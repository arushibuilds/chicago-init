# Live from the web (Tavily + Claude)

`/discover` shows real events, pop-ups/sales and happy hours for a neighborhood, plus a profile for any local business, built from the live web.

## How it works

1. **Tavily** runs 3 searches in parallel (`searchDepth: advanced`): events and holiday markets/sales (with the current month and year in the query, which stops stale pages), and happy hours.
2. **Claude** (`claude-haiku-5-5` by default, `CHI_CLAUDE_MODEL` to change) gets today's Chicago date and turns the results into structured items through a forced tool call.
3. **Validation in code** (not trusted to the model): every item's `sourceUrl` must be a URL Tavily actually returned; events/deals must have a date that is today to 14 days out; profiles with no cited facts count as "not found".
4. **Cache:** results are saved (Netlify Blobs on Netlify, `.data/web-cache.json` locally). Page loads only read the cache. Live calls happen only when someone presses **Refresh from the web** or **Build profile**.
5. **Fallback:** if a live call fails or runs past the time budget (`CHI_WEB_BUDGET_MS`, default 9000 ms per call), the page shows the last cached result, or a saved snapshot of real results from Dec 12, with a yellow notice. The demo never shows an empty screen.

Code: `lib/web/core.ts` (pipeline, no Next imports), `lib/web/index.ts` (cache + fallback), `lib/web/snapshot.ts`, `app/discover/*`. The only change to existing pages is a "Live from the web →" link on the Around me feed.

## Setup

Add to `.env.local` (locally) and Netlify environment variables:

```
TAVILY_API_KEY=...
ANTHROPIC_API_KEY=...
# optional
CHI_CLAUDE_MODEL=claude-haiku-5-5
CHI_WEB_BUDGET_MS=9000
```

## Tests

```bash
npm run test:web        # offline: fake Tavily + Claude, checks validation, failures, fallbacks
npm run test:web:live   # real keys: 3 neighborhoods + 3 profiles, prints items, timings and warnings
```

The live test warns if a neighborhood returns fewer than 3 items or no dated events, if a call takes more than 9 s (risky on Netlify), or if the fictional seed business "Luna Cafe" comes back with a made-up profile.
