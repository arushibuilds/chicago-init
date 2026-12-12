# Build Plan: Chi-init Resident App (mobile-first web app)

**Status:** Draft v0.1 (2026-12-12)
**Companion to:** `Mobile app Chicago- Init.md` (the PRD)
**Reference project:** the owner Portal, `Claude Code\Chicago business portal\chi-init`

> **Decided.** The PRD describes a mobile app; this plan builds it as a **mobile-first web app (installable PWA)** on the same stack as the Portal. That gives one codebase style, one design system, and one backend for both products. If a store-listed iOS/Android app is needed later, the PWA can be wrapped (for example with Capacitor) without a rewrite. See decision D1.

---

## 1. What the Portal is built with

Read from the Portal's source on 2026-12-12.

| Layer | Portal uses | Resident app will use |
|---|---|---|
| Framework | Next.js **16.5.1**, App Router, `src/` layout | Same version, same layout |
| UI | React **19.3.1**, TypeScript 5 | Same |
| Styling | Tailwind CSS **4.3.3** with `@theme` tokens in `globals.css`, Turbopack | Same, tokens copied verbatim |
| Icons | `@phosphor-icons/react` | Same |
| Fonts | `next/font/google`: Bricolage Grotesque (display), Atkinson Hyperlegible (body) | Same |
| Data | Demo store in `localStorage` (`src/lib/store.tsx`), seeded by `seed.ts`; comment says swap to **Supabase (Postgres + Realtime)** | Supabase, shared with the Portal (Phase 3) |
| External data | Tavily via a server route (`src/app/api/tavily`), key server-only | Not needed in the resident app at first |
| Lint | ESLint 10 + `eslint-config-next` | Same |
| Hosting | Not set up yet (default Next.js README points to Vercel) | Vercel, alongside the Portal |

**Note for whoever builds this:** the Portal's `AGENTS.md` warns that this Next.js version has breaking changes from older versions. Read `node_modules/next/dist/docs/` before writing code, and follow its upgrade reminders.

## 2. Design aesthetic to carry over

The Portal's look is **"cartoon dark sticker"**. The resident app reuses it as-is so the two feel like one brand.

**Tokens (copy `@theme` from the Portal's `globals.css`):**
- Background `ink #14121f` with a faint halftone-dot pattern; cards `plum #1f1d2e` / `plum-2 #2a2740`; outlines `line #0b0a12`; text `cream #fff8e7`, secondary `haze #b9b3cc`.
- Accents, one per category: `tomato` food, `sun` cafés, `mint` third spaces, `bubble` bookstores, `sky` games.
- Dark color scheme only, theme color `#14121f`.

**Signature patterns (reuse the CSS classes):**
- `.sticker` cards: 3px ink outline plus a hard offset shadow in the card's category color.
- `.press` buttons: chunky outline that sinks into its shadow when tapped.
- `.flashing` outline pulse for live flash offers.
- `.tilt-l` / `.tilt-r` slight rotation on hero stickers.
- Visible yellow focus ring; reduced-motion support already built in.

**Mobile adaptations (new, kept in the same style):**
- Bottom tab bar instead of the Portal's top tab strip; tabs are `.press` buttons.
- Hard shadows reduced from 6px to 4px on narrow screens so cards fit.
- Tap targets at least 44px; primary actions in the bottom half of the screen.
- Safe-area insets (`env(safe-area-inset-*)`) for notched phones when installed.
- Bottom sheets for filters and the place preview on the map.

## 3. How the app relates to the Portal

The Portal today already contains a resident-facing side (tabs Tonight, Deals, Events, Spaces, Stories) next to its "For owners" view. Its data model already covers much of the PRD:

| PRD need | Already in the Portal | Gap to add |
|---|---|---|
| Third-space place types | Categories: food, cafés, third spaces, bookstores, games | None; the resident app shows all five |
| Wi-Fi, outlets, quiet, kids, late, accessible | `AMENITY_TAGS` (as free tags) | Turn into structured attributes |
| "How busy is it" (PRD P1) | Live seat meter: open / filling / full | None; **promote to P0**, it is the Portal's strongest live signal |
| Events (PRD P1) | `EventItem` with host and price | None |
| Neighborhood browse | 9 neighborhoods in `NEIGHBORHOODS` | Pilot set to confirm |
| Owner claim | `claimed` flag | Real auth and ownership (Supabase) |
| Noise level, cost to stay, lingering policy, group-friendly | Not present | Add fields |
| Attribute source and last-verified date | Not present | Add fields |
| Deals, specials, flash offers | Present | PRD listed no deals; decide (D3) |

**Consequence:** the shared data model should be defined once and used by both apps. Section 5, Phase 1 does this before any screens are built.

## 4. Proposed architecture

```
Supabase (Postgres + Auth + Realtime + Storage)
   ├── Portal (Next.js, existing)      owners write: profile, attributes, seats, events, offers
   └── Resident app (Next.js, new)     residents read; save places; confirm or report attributes
```

- **Separate Next.js app** for residents, in its own folder next to the Portal. Recommended later: move both into one repository with a shared `packages/core` for types, categories, and design tokens (decision D2).
- **Rendering:** place and neighborhood pages server-rendered for fast first load and shareable links; live parts (seat meter, flash offers) are client components subscribed to Supabase Realtime.
- **Saved places:** stored on the device (`localStorage`) at first, per the PRD's "no account required"; synced to Supabase once accounts exist.
- **Map:** MapLibre GL with a dark style tuned to the palette (no per-load fee), or Mapbox (decision D4). Directions hand off to the phone's maps app.
- **PWA:** web app manifest, icons, service worker caching the shell and saved places for spotty connections.

## 5. Phased build plan

Each phase ends with something runnable.

### Phase 0: Scaffold (about 1 day)
- Create the app with the same versions as the Portal (Next 16.5.1, React 19.3.1, Tailwind 4.3.3, Phosphor, ESLint config).
- Copy `globals.css` tokens and classes, and the font setup from `layout.tsx`.
- Copy `types.ts`, `categories.ts`, `time.ts`, and `seed.ts` so both apps run on the same demo data.
- Add the PWA manifest and app icons.
- **Done when:** `npm run dev` shows an empty shell with the bottom tab bar in the Portal's style.

### Phase 1: Shared data model (2 to 3 days)
- Extend `Business` with structured third-space attributes: `wifi`, `outlets`, `noise`, `seating`, `costToStay`, `lingering`, `groupFriendly`, `accessibility`, each carrying `source` (admin / owner / resident) and `verifiedAt`.
- Write the Supabase schema: `businesses`, `attributes`, `events`, `specials`, `seat_status`, `attribute_reports`, `owners`.
- Agree the model with the Portal side before either app depends on it.
- **Done when:** the schema and TypeScript types are reviewed and both apps' seed data fit them.

### Phase 2: Core screens on demo data (1 to 2 weeks)
| Screen | Contents |
|---|---|
| **Home: "What are you looking for?"** | Intent stickers (work, read or study, friends, meet people, with kids), reusing the Portal's tilted category-sticker hero; "open now near you" strip |
| **Results (list)** | Sticker cards with seat meter, key attributes, distance, open-now; filter bottom sheet |
| **Neighborhoods** | Grid of neighborhood stickers, then results for that area |
| **Place page** | Photos, attribute summary, seat meter, hours, today's events, one-tap directions / call / website / share, "Is this still right?" |
| **Saved** | Saved places on the device |
- **Done when:** a tester can go from Home to a place and tap directions in under a minute on a phone.

### Phase 3: Backend and live Portal connection (1 to 2 weeks)
- Stand up Supabase; move the Portal's store and the resident app onto it.
- Realtime subscriptions so an owner changing seats or starting a flash offer in the Portal shows up on residents' phones within seconds (the Portal's demo already does this between browser tabs).
- Row-level security: owners edit only their own places; residents can only submit confirmations and reports.
- **Done when:** a change in the Portal appears live in the resident app on a different device.

### Phase 4: Map and location (1 week)
- Map view with category-colored sticker pins; place preview as a bottom sheet.
- Location permission asked only when the user taps "near me"; neighborhood fallback if denied.
- **Done when:** map and list show the same filtered results.

### Phase 5: Polish, test, launch pilot (1 week)
- Install prompt, offline shell, safe-area handling.
- Accessibility pass (contrast on the dark palette, screen-reader labels on stickers and the seat meter).
- Testing on real iOS Safari and Android Chrome.
- Deploy to Vercel; real data for the pilot neighborhoods.
- **Done when:** pilot users can install it and the PRD metrics are being recorded.

Durations assume one developer and are placeholders.

## 6. Decisions needed

| # | Decision | Recommendation |
|---|---|---|
| D1 | Mobile-first web app (PWA), or a native app from the start? | **Decided (2026-12-12): PWA.** Wrap later only if store presence is needed |
| D2 | Separate repository, or one repository with the Portal? | Separate to start; merge into one with shared packages before Phase 3 |
| D3 | Show the Portal's deals, specials, and flash offers to residents? | Yes: they are not payments, and they give owners a reason to keep data fresh. The PRD's non-goals should be updated if agreed |
| D4 | Map provider | MapLibre (no per-load cost) unless the team already has Mapbox |
| D5 | Should the Portal's own resident tabs stay, or does this app replace them? | Keep the Portal owner-focused and move resident browsing here, to avoid building it twice |

## 7. Risks

| Risk | Mitigation |
|---|---|
| Portal and app drift apart in data model | Phase 1 shared model first; shared package in one repository |
| Portal has no backend yet, so "live" only works in one browser | Phase 3 is required before any public pilot |
| PWA limits on iOS (install flow, push notifications) | Acceptable for pilot; revisit with D1 if push becomes important |
| Dark sticker style may have contrast issues outdoors in sunlight | Check contrast in the accessibility pass; consider a light variant later |
