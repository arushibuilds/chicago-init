# Chi-init: Chicago In IT

**Where Chicago goes to get LOCAL.**

A neighborhood dashboard that opens with one question: *what are you looking for today?* Events, deals, happy hours, third spaces with live seats, venues for rent and the people organizing things, all in one place.

**Program finder demo (live):** https://chicago-init.netlify.app/programs/

## Problems

| Who | Problem |
| --- | --- |
| Residents | Sales and events around them are scattered across platforms |
| Small businesses | Limited visibility without paying for ads or posting constantly |
| Venue owners | Spaces sit underused |
| Third-space seekers | Hard to find welcoming spaces outside work and home |
| Neighborhoods | No central, live source of community info |

Background research: [docs/research.md](docs/research.md). In the Chicagoland Chamber/UIC survey, marketing was the top reason owners expected to need more capital.

## Users

Residents, business owners, third-space seekers, venue owners, event hosts and organizers.

## Features

1. **Partner portal:** claim a pre-built business profile and manage it.
2. **Happy hours:** weekly schedule with an "on now" view.
3. **Live seat availability:** the business sets max occupancy and controls the open seat count. Counts older than 2 hours are marked out of date.
4. **Claimable profiles:** every business has a profile before its owner signs up, seeded from the web with Tavily.
5. **Venue registration:** list a space for rent with capacity, amenities and price.
6. **Hosts and organizers:** publish events at a listed venue or anywhere else, and request a venue.

## Testing scenarios

All six are covered by `tests/e2e.cjs`. The neighborhood catalog, seed coverage, browser-data migration and entity API are also covered by `npm run test:neighborhoods`.

| Persona | Scenario |
| --- | --- |
| Resident | Signs in and sees events and deals around them |
| Business owner | Claims a profile, sets live seats and posts a deal to increase foot traffic |
| Third-space seeker | Filters for wifi, outlets and quiet |
| Venue owner | Lists a space for rent and receives booking requests |
| Organizer | Requests a venue and hosts an event |
| System | An expired promotion is removed immediately |

## Chi-init neighborhood expansion

Chi-init supports 15 Chicago neighborhoods: Logan Square, Wicker Park, Pilsen, Hyde Park, Bronzeville, Chinatown, Little Village, Andersonville, Uptown, Rogers Park, Albany Park, West Loop, Lincoln Park, South Shore and Austin.

The original Tavily data is preserved. The 12 added neighborhoods each have an initial source-linked business profile in `src/data/neighborhood-expansion.json` (researched December 17, 2026). This separate seed file survives future Tavily imports. Returning browser sessions receive missing expansion profiles without losing their saved claims or events. New profiles have no claimed seats, unverified amenities, dated events or active promotions invented for them.

To extend the catalog, update `src/neighborhoods.ts`, add sourced listings and run `npm run test:neighborhoods` and the browser tests. Confirm current hours and offers with the business before adding time-sensitive data.

## Tavily

- **Research:** seed data (events, promotions, organizers, community groups, places) for Logan Square, Wicker Park and Pilsen comes from Tavily research runs, imported with `npm run import-research -- <events.json> <places.json>`.
- **Entity:** "Build my profile from the web" in the partner portal calls `/api/entity`, a Netlify Function that uses Tavily search to draft a business profile (summary, address, website, sources).

## Run it on localhost

```bash
git clone https://github.com/arushibuilds/chicago-init.git && cd chicago-init
```

```bash
npm install
```

For "Build my profile from the web", put your Tavily key in `.env.local` (git-ignored, never committed):

```bash
echo "TAVILY_API_KEY=your-key-here" > .env.local
```

```bash
npm run dev
```

Open http://localhost:5173. `npm run dev` also serves `/api/entity`, so the Tavily lookup works locally without Netlify.

Tests use Playwright. Install its browser once:

```bash
npx playwright install chromium
```

Then build, serve and run:

```bash
npm run build && npm run preview -- --port 4173
```

```bash
BASE_URL=http://localhost:4173 npm run test:e2e
```

## Deploy (Netlify)

`netlify.toml` builds with `npm run build` and publishes `dist`. Set **`TAVILY_API_KEY`** in Netlify environment variables so the Entity lookup works.

The program finder demo is a static page in `public/programs/index.html`. It deploys with the dashboard and is served at https://chicago-init.netlify.app/programs/. Locally, open `/programs/` after `npm run build && npm run preview`.

## Prototype limits

- Sign-in is a persona picker, no passwords.
- Data is saved in the browser (localStorage), so changes are visible only in that browser. A shared backend is the next step.
