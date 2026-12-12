# Chi-init: Chicago In IT

**Where Chicago goes to get LOCAL.**

## Problem

Small businesses in Chicago have unused capacity (empty seats, quiet hours, event space) and deals nobody nearby hears about. Locals have no single place to see **what sales, deals and events are going on around them**, right now. Hosts looking for venues have the same gap.

> Draft: problem statement to be expanded.

## Users

| User | Need |
| --- | --- |
| Venue owners / small businesses | Fill seats and space, promote happy hours and events |
| People looking for third spaces | Find somewhere to go right now, with seats available |
| Event hosts / organizers | Find and book venues for their events |

## Features

See [docs/MVP.md](docs/MVP.md) for MVP scope and tech plan.

### 1. Chicago Business Partner Portal
- Pre-built profile for each business, which the owner can claim
- Owner manages listing details, hours and offers

### 2. Happy Hours
- Businesses post happy hour times and deals
- Users browse what is on now and nearby

### 3. Deals (what's for sale)
- Businesses post sales and deals with an end date
- Users see active deals around them, nearest first

### 4. Live Seat Availability
- Business sets max occupancy
- Business controls live seat count shown to users

### 5. Venue Registration
- Register where an event is hosted
- Venue details: space, capacity, amenities

### 6. Hosts / Organizers
- Hosts can be independent of the venue
- Hosts provide event details or describe the space they need

## Testing Scenario

1. User logs in to see what is going on around them:
   - Events
   - What's for sale: the deals

Automated in `tests/e2e.cjs`, along with the owner (seats, deals, claim) and host (publish event) flows.

## Run the Prototype

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and use a demo account (password `chicago`):

| Account | Role |
| --- | --- |
| local@chi-init.demo | Local looking for a third space |
| owner@chi-init.demo | Business owner (Luna Cafe) |
| host@chi-init.demo | Event host / organizer |

Reset demo data with `npm run seed`. Run the end-to-end test against a running app with `BASE_URL=http://localhost:3000 npm run test:e2e`.

### Prototype notes

- Data lives in a local JSON file (`.data/db.json`) built from fictional seed data in `lib/seed.ts`. The plan is to move to Supabase (see `docs/MVP.md`).
- Login uses demo accounts only. No sign-up, no claim verification yet.
- Set `SESSION_SECRET` before deploying anywhere public.

## Deploy to Netlify

The repo is Netlify-ready (`netlify.toml`). On Netlify the app stores data in Netlify Blobs automatically, so seat updates, deals and events persist.

1. In Netlify: **Add new site → Import an existing project → GitHub →** `arushibuilds/chicago-init`, pick the branch to deploy. Build settings come from `netlify.toml`.
2. **Site configuration → Environment variables:** add `SESSION_SECRET` set to a long random string (32+ characters), marked secret. The site refuses logins without it.
3. Deploy. The first visit seeds the demo data.

Every push to the chosen branch redeploys.
