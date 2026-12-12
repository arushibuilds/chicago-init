# Chi-init: cartoon dashboard

Where Chicago goes to get local.
A dark-mode, card-based portal for Chicago small businesses.

## What it does

- Tonight feed with live flash offers, seats, happy hours, and events.
- Tabs for Deals, Events, Spaces, Stories, and For owners, all in one top bar.
- Five categories: food spaces, cafés, third spaces, bookstores, and games and cards.
- One-tap seat status that shows "Not updated" after an hour.
- Flash offers with a live countdown.
- Story and legacy cards with a "Since" year and a milestone timeline.
- Owner signup in three steps, plus claiming an existing listing.
- Cards resize between small, medium, and large, and fit any screen.

## Stack

Next.js 16, TypeScript, Tailwind CSS 4, and Phosphor duotone icons.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Tavily

- Tavily is a placeholder for now and returns sample data.
- The code lives in `src/lib/tavily.ts`, and the server route is `src/app/api/tavily/route.ts`.
- To link it, copy `.env.example` to `.env.local` and set `TAVILY_API_KEY`.
- Then replace the two `TODO(tavily)` blocks with real calls.

## Data

- Demo data is stored in the browser with localStorage.
- Open tabs update each other live.
- Every business in the demo is fictional. The neighborhoods are real.
