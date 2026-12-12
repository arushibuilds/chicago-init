# PRD: Chicago Third Space Finder

**Status:** Draft v0.2 (2026-12-12)
**Working name:** TBD
**Owner:** TBD

> **How to read this draft.** Confirmed inputs so far: (1) a mobile app for local Chicago users, (2) it shows Chicago businesses, (3) the users are people looking for a *third space*, (4) it will connect later to a business-owner portal. Everything else is a proposal. Items marked **[ASSUMPTION]** are my guesses; the open questions in section 12 are the ones that change the plan most.

---

## 1. Summary

A mobile app that helps Chicagoans find a **third space**: somewhere that is not home and not work, where they can linger, work, read, meet people, or just be around others. The app shows Chicago businesses and venues through that lens, answering "can I actually spend time here, and what is it like?" rather than "what does this place sell?"

## 2. Problem

- People want places to spend time outside home and work, and remote work, living alone, and long Chicago winters make that need sharper.
- Existing tools (Google Maps, Yelp) describe places as things to buy from. They do not reliably answer the questions a third-space seeker has: *Can I stay two hours? Is there seating? Wi-Fi and outlets? Is it loud? Do I have to keep buying things? Is it open late? Will I feel welcome alone, or with a group?*
- That information lives in scattered reviews, Reddit threads, and word of mouth.
- Businesses that welcome lingering have no way to signal it, and those that do not have no way to say so either.

## 3. Product principle

**Every listing answers "what is it like to spend time here?"** A place belongs in the app only if someone can reasonably stay a while. A takeout counter with no seating is a Chicago business but not a third space, so it is out.

## 4. Goals and non-goals

### Goals (first version)
1. A user can find a place that fits what they want to do right now (work, read, meet, hang out) in under a minute.
2. Every listing carries third-space attributes, not just name and hours.
3. The data model and backend are built so the portal can connect later without rework.

### Non-goals (first version)
- Ordering, booking, or payments.
- Star ratings and long-form reviews.
- Coverage outside the City of Chicago.
- Non-business public spaces (libraries, park fieldhouses, community centers).
- The portal itself (see section 9).
- Social features such as friends, messaging, or meetups **[ASSUMPTION: deferred, though "meeting people" may turn out to be core; see open question 3]**.

## 5. Target users

| User | Situation | What they need |
|---|---|---|
| **Remote or hybrid worker** | Wants to get out of the apartment for a few hours | Wi-Fi, outlets, seating, tolerance for laptops |
| **Student** | Needs somewhere to study, often late and on a budget | Late hours, quiet, low or no cost |
| **Person seeking community** | New to the city or wanting more connection | Places with regulars, events, communal tables, a welcoming feel |
| **Friends or small groups** | Want to meet somewhere without a reservation or a bar tab | Group seating, conversation-friendly noise level |
| **Parents and caregivers** | Need somewhere to go with kids | Kid-friendly, space for strollers, restrooms |

**[ASSUMPTION]** The remote worker and the person seeking community are the two primary users. They want different things, so the app lets the user say what they are looking for instead of guessing.

## 6. What counts as a third space

**[ASSUMPTION]** Included types:

- Cafes and tea houses
- Bookstores, record shops, and other browse-and-stay retail
- Board game cafes, arcades, craft and maker spaces
- Breweries, taprooms, and bars with a daytime or hangout character
- Food halls and markets with shared seating
- Co-working spaces with day passes

**Confirmed: businesses only.** Free public places such as Chicago Public Library branches, Park District fieldhouses, and community centers are out of scope. This keeps every listing claimable by an owner in the portal. One consequence to keep in mind: nearly every listing will be "purchase expected", so users looking for a free place to sit will find few options.

## 7. Key user stories

- As a user, I can say what I want to do (work, read or study, meet friends, meet new people, bring kids) and see places that fit.
- As a user, I can see third spaces near me on a map and in a list.
- As a user, I can browse by neighborhood.
- As a user, I can filter by attributes: Wi-Fi, outlets, noise level, open late, free to sit, group seating, kid-friendly, accessible.
- As a user, I can see at a glance what a place is like before I travel there, and whether it is open now.
- As a user, I can get directions, call, or share a place in one tap.
- As a user, I can save places I like.
- As a user, I can flag information that is wrong or confirm that it is right.

## 8. Functional requirements

### P0: required for launch
| # | Requirement |
|---|---|
| F1 | "What are you looking for?" entry point with intents: work, read or study, hang out with friends, meet people, with kids |
| F2 | Map view and list view centered on the user's location, with a neighborhood fallback if location is denied |
| F3 | Neighborhood browse |
| F4 | Attribute filters (see table below) plus "open now" and "open late" |
| F5 | Text search by name and keyword |
| F6 | Place page: photos of the seating and interior, attribute summary, hours, address, contact, short description |
| F7 | One-tap actions: directions (handed to the device's maps app), call, website, share |
| F8 | Saved places, stored on the device with no account required |
| F9 | "Is this still right?" confirmation and "report incorrect info" on each attribute |
| F10 | Internal admin tool to add and edit places and their attributes |
| F11 | Backend API and data model designed for the portal to connect later (section 9) |

### Third-space attributes (the core data)
| Attribute | Values |
|---|---|
| Good for | Working, reading or studying, conversation, meeting people, kids |
| Wi-Fi | Yes, no, or time-limited |
| Outlets | Plenty, some, none |
| Noise level | Quiet, moderate, lively |
| Seating | Amount and type: tables, couches, communal, outdoor |
| Cost to stay | Free, purchase expected, cover or pass |
| Lingering policy | Welcome, time limits at busy hours, laptops discouraged |
| Group-friendly | Fits 4 or more |
| Hours | Including "open after 8pm" |
| Restrooms | Yes or no; customer-only |
| Accessibility | Step-free entry, accessible restroom |
| Events | Hosts regular events (open mic, game night, book club) |

### P1: soon after launch
- Portal connection (section 9)
- Accounts, with saved places synced across devices
- Events listing: what is happening at third spaces this week
- "How busy is it" signal, from user check-ins or owner updates
- Lists and collections, such as "quiet places in Lakeview" or "open past 10pm"

### P2: later
- Community features: regulars, groups, meetups
- Short user tips instead of reviews, such as "back room is quieter"
- Spanish-language support **[ASSUMPTION: may deserve P1]**
- Personalized recommendations

## 9. The portal (later phase)

**Confirmed:** the portal is a web portal for business owners and venue managers, where they manage how their place appears in the app. The feature list below is still a proposal.

The portal would let an owner:
- Claim their place and verify ownership
- Edit hours, photos, description, and third-space attributes
- State their lingering policy directly ("laptops welcome weekdays, not weekend brunch")
- Post events
- See basic stats: views, saves, directions taps

**What the first version must do to be portal-ready:**
- Each place has a stable ID and an ownership field, empty until claimed.
- Each attribute records its source (admin, user confirmation, owner) and when it was last verified, so owner-supplied and community-supplied data can coexist and conflicts are visible.
- The admin tool and the mobile app both use the same API the portal will use.
- Authentication is designed with a business-owner role in mind, even if only admins exist at first.

## 10. Data

This is the highest-risk part of the product. Third-space attributes do not exist in any ready-made source, so they have to be collected.

**Proposed approach:**
1. **Seed the place list** from City of Chicago business license data, filtered to relevant categories. *Licensing terms and data quality are not yet verified.*
2. **Hand-collect attributes** for 2 to 3 pilot neighborhoods by visiting or calling. This is slow but is what makes the app worth opening.
3. **Keep it current** through user confirmations (F9), and later through owners in the portal.

**[ASSUMPTION]** Launching in a few dense neighborhoods with complete attribute data beats launching citywide with only names and addresses.

## 11. Platform, metrics, and risks

### Platform
- Mobile-first web app (installable PWA) on the same stack and design system as the owner Portal (Next.js, React, Tailwind, Supabase). See `Build plan - Chi-init resident app.md`.
- Backend with a places database supporting geographic queries, an image store, and an API shared by the app, admin tool, and portal.
- Map provider chosen partly on cost.

### Success metrics
| Metric | Why it matters |
|---|---|
| Action rate: directions, call, or save per session | Did the user find somewhere to go? This is the core value. |
| Weekly active users and 30-day retention | Is it becoming a habit? |
| Attribute completeness in pilot neighborhoods | Target 90% or more of listings with all core attributes |
| Attribute confirmations and corrections per week | Is the community keeping data fresh? |
| After portal launch: share of places claimed | Is the business side working? |

Numeric targets are open until launch scale and budget are known.

### Risks
| Risk | Mitigation |
|---|---|
| Attribute data is expensive to collect and goes stale | Pilot neighborhoods first; user confirmations; show "last verified" dates; portal later |
| Businesses object to being listed as a place to linger | Lingering policy attribute; honor removal and correction requests; portal gives owners control |
| Users overstay and businesses blame the app | Show "purchase expected" and time-limit norms prominently |
| "Why not just use Google Maps?" | Intent-based entry and attributes that Maps does not have |
| Portal is built separately and its needs drift from the app's API | Agree the shared API and data model before either side is built |

## 12. Open questions

Ordered by how much the answer changes the plan.

1. **Portal details.** It is confirmed as a business-owner portal. Still open: does it already exist or is it built new, who builds it, and when?
2. **Is the core need a place, or people?** Finding a spot to sit is a directory; finding community is a social product. They lead to different apps.
3. **Who collects the attribute data** for the pilot neighborhoods, and which neighborhoods?
4. **How is this funded or how does it make money?** Portal subscriptions, sponsorship, a grant, a client?
5. **Who is building it?** Team, budget, and timeline.
6. **iOS, Android, or both at launch?**

## 13. Proposed milestones

| Phase | Outcome |
|---|---|
| 0. Discovery | Answer open questions; interview 5 to 10 third-space seekers and 5 venue owners; verify data sources |
| 1. Design | Flows, wireframes, clickable prototype of the intent-based search |
| 2. Data | Seed places and collect attributes for pilot neighborhoods |
| 3. Build | P0 features, admin tool, portal-ready API |
| 4. Pilot | Release in pilot neighborhoods; measure action rate and data freshness |
| 5. Portal | Connect the portal; owner claims and editing |
| 6. Expand | More neighborhoods, P1 features |
