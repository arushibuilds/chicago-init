# Chi-init MVP Scope and Tech Plan

Status: v0.2, prototype built 2026-12-12

## 1. MVP Goal

Prove one loop: **a Chicago business posts live seats, a happy hour or a deal, and a local logs in, sees what is going on around them, and shows up.**

Launch in 1 to 2 neighborhoods (for example Logan Square and Wicker Park) with 25 to 50 claimed businesses before expanding.

## 2. Scope

### In (MVP)

| Feature | MVP version |
| --- | --- |
| Business profiles | Seeded from City of Chicago business license open data. Owners claim via email or phone verification, then edit details. |
| Partner portal | Web dashboard: edit profile, hours, photos, happy hours, seat count. Mobile-friendly so staff can update from a phone. |
| Happy hours | Recurring weekly schedule plus a deal description. "On now" filter. |
| Deals (what's for sale) | Owner posts a deal with an end date. Users see active deals nearby, nearest first. |
| Live seat availability | Owner sets max occupancy. Staff update open seats with +/- buttons or presets (Open, Filling up, Full). Shows "last updated X min ago". Auto-hides after 2 hours of no update. |
| Discovery (users) | "Around me" feed after login: events, deals, happy hours on now, live seats. Neighborhood filter. Map view next. |
| Venue registration | Business marks itself as event-capable: capacity, space type, amenities, contact. |
| Hosts / organizers | Host account and profile. Browse event-capable venues and send an inquiry. Venue gets it by email and in the portal. |

### Out (post-MVP)

- Payments, bookings and deposits
- Reservations or holding a seat
- Native iOS/Android apps (MVP is a mobile-first web app / PWA)
- POS or sensor integrations for automatic seat counts
- Reviews and ratings
- Ticketed public events and event feeds
- Messaging beyond a single inquiry thread

## 3. Users and Key Flows

1. **Local (third-space seeker):** log in → see events and deals around them, plus happy hours and live seats → open a business → go.
2. **Venue owner:** find business → claim → verify → set max occupancy and happy hours → update seats during service.
3. **Host / organizer:** sign up → browse event-capable venues by capacity and amenities → send inquiry → continue by email.

## 4. Testing Scenarios

1. Resident logs in and sees events and deals around them.
2. Business owner claims a profile and increases foot traffic (live seats, deals, happy hours).
3. Third-space seeker filters for wifi, outlets and quiet.
4. Venue owner rents out their space.
5. Organizer hosts an event.
6. System removes an expired promotion immediately.

## 5. Build Status (prototype, 2026-12-12)

Rebuilt from scratch as a dashboard ("What are you looking for today?").

| Area | Status |
| --- | --- |
| Stack | Vite + React + TypeScript + Tailwind, static on Netlify, one Netlify Function |
| Sign-in | Persona picker: Resident, Business owner, Third-space seeker, Venue owner, Organizer |
| Data | Seeded from Tavily research (40 places, 71 events, 53 promotions, 12 organizers across Logan Square, Wicker Park, Pilsen). Saved in localStorage. |
| Tavily Entity | `/api/entity` drafts a business profile from the web. Needs `TAVILY_API_KEY` in Netlify. |
| Expiry | Expired deals are deleted on load and checked every second |
| Tests | `tests/e2e.cjs`, 15 checks covering all 6 scenarios, all passing |

The stack below is the target for the real product (shared data, accounts, verification). The prototype keeps the same data shapes so it can move over.

## 6. Tech Plan

### Recommended stack

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (App Router) + TypeScript + Tailwind | One codebase for public site, portal and host flows. Good SEO for business pages. |
| Backend / DB | Supabase (Postgres + Auth + Realtime + Storage) | Fast to ship, row-level security for roles, realtime for seat counts. |
| Geo | PostGIS on Supabase, Mapbox GL for maps | Nearby queries and neighborhood filters. |
| Email | Resend | Claim verification and host inquiries. |
| SMS (optional) | Twilio | Phone verification for claims. |
| Hosting | Vercel | Zero-config with Next.js. |
| Analytics | PostHog | Funnels for claim and discovery loops. |

Alternative if the team prefers more control: Next.js + Postgres on Neon + Prisma + Clerk auth + Pusher/Ably for realtime. Slower to build, same shape.

### Data model (core tables)

- `users` (id, role: local | owner | host | admin)
- `businesses` (id, name, address, geo point, neighborhood, category, license_id, claimed_by, verified_at)
- `business_hours` (business_id, day, open, close)
- `happy_hours` (business_id, day, start, end, description)
- `occupancy` (business_id, max_capacity, current_open_seats, status, updated_at)
- `venue_profiles` (business_id, event_capacity, space_type, amenities[], min_notice_days)
- `hosts` (user_id, name, org, bio)
- `inquiries` (host_id, business_id, event_date, headcount, message, status)
- `claims` (business_id, user_id, method, code, status)

### Key technical decisions

- **Seat count is manual and owner-controlled.** It matches your requirement and avoids hardware. Freshness ("updated 5 min ago") and auto-expiry keep it honest.
- **Realtime:** subscribe to the `occupancy` table so the map updates live.
- **Seeding:** import Chicago business license data (data.cityofchicago.org), filtered to food, drink and cafe license types, so every business has a profile before it claims.
- **Roles enforced in the DB** with row-level security: owners can only edit businesses they have claimed.

## 7. Milestones (about 8 weeks, 1 to 2 builders)

| Week | Deliverable |
| --- | --- |
| 1 | Repo setup, Supabase schema, auth with roles, CI/deploy |
| 2 | Business data import and public business pages |
| 3 | Claim and verify flow, partner portal profile editing |
| 4 | Happy hours and seat availability (portal + realtime) |
| 5 | Discovery map/list with filters |
| 6 | Venue profiles, host accounts, inquiries |
| 7 | Admin tools (approve claims, moderate), analytics, polish |
| 8 | Pilot launch in 1 to 2 neighborhoods |

## 8. Success Metrics (pilot)

- 25+ claimed businesses, 60%+ of them updating seats or happy hours weekly
- Seat status freshness: median update under 60 minutes during open hours
- 500+ weekly active locals
- 20+ host inquiries sent, 25%+ get a venue reply

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| Owners stop updating seat counts | One-tap updates, presets, auto-expiry, reminder nudges |
| Cold start (no users, no businesses) | Seeded profiles, start in one neighborhood, in-person onboarding |
| Fake or contested claims | Verification plus admin approval |
| Stale data looks broken | Show "last updated", hide stale counts |

## 10. Open Questions

1. Which launch neighborhood(s)?
2. Business categories at launch: bars and cafes only, or also coworking, libraries, bookstores?
3. Free for businesses in the pilot, or a paid tier from day one?
4. Do hosts need booking/payment in v1, or is an inquiry enough?
