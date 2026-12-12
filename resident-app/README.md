# Chi-init Resident App

**Find your third space in Chicago.** A mobile-first web app (installable PWA) for people looking for somewhere to be that isn't home or work: cafés, bookstores, game rooms and neighborhood spots where you can stay a while.

This app is separate from the business owner Portal. It uses the same stack and the same "cartoon dark sticker" design, so the two read as one brand. Owners manage their places in the Portal; residents find them here.

- Product requirements: [docs/PRD - Mobile app Chicago- Init.md](docs/PRD%20-%20Mobile%20app%20Chicago-%20Init.md)
- Build plan: [docs/Build plan - Chi-init resident app.md](docs/Build%20plan%20-%20Chi-init%20resident%20app.md)

## Run it

```bash
cd resident-app
npm install
npm run dev
```

Open http://localhost:3000. On a phone on the same Wi-Fi, use your computer's local IP address. To try installing it as an app, run a production build (`npm run build && npm start`); the service worker only registers in production.

## What's in this first version

| Screen | What it does |
| --- | --- |
| Home | "Where to be today?" Pick what you want to do: get work done, read or study, hang with friends, meet new people, bring the kids. Shows places with room right now. |
| Explore | Search, intent chips, and a filter sheet: has room, free to sit, fits a group, amenities, neighborhood. Places with room and live offers sort first. |
| Place page | Live seat meter, flash offers, "What it's like" (noise, cost to stay, how long you can stay, group size), specials, upcoming events, story, directions, save and share. "Is this still right?" lets residents confirm or report attributes. |
| Events | Upcoming events at third spaces this week. |
| Saved | Saved places, kept on the phone. No account needed. |

PWA: web app manifest, home-screen icons, safe-area handling for notched phones, and a network-first service worker that keeps the app shell available offline.

## Stack (matches the Portal)

Next.js 16.5.1 (App Router, Turbopack), React 19.3.1, TypeScript, Tailwind CSS 4.3.3 with `@theme` tokens, Phosphor icons, Bricolage Grotesque and Atkinson Hyperlegible fonts.

This Next.js version has breaking changes from older versions. Read `node_modules/next/dist/docs/` before changing framework-level code.

## Data

All data is demo data, copied from the Portal's seed so both apps show the same fictional places. `src/lib/types.ts` matches the Portal's `Business`, `EventItem` and `Special` shapes field for field, plus a new `space` object for third-space attributes (`goodFor`, `noise`, `costToStay`, `lingering`, `groupFriendly`, and who verified them and when).

Saved places and attribute feedback are stored in `localStorage` for now.

## Next steps (from the build plan)

1. Agree the shared data model with the Portal, including the new `space` attributes.
2. Move both apps onto Supabase so seat changes and flash offers from owners appear here live.
3. Send "Is this still right?" reports to the backend so owners see them in the Portal.
4. Add a map view and "near me" location.
5. Deploy (this folder is not wired into the repo's Netlify config, which builds the Portal at the repo root).
