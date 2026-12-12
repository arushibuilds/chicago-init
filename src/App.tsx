import { useEffect, useState } from "react";
import { RESEARCH_DATE } from "./data/initial";
import { PERSONAS, persona as personaOf, type Section } from "./personas";
import { resetDemo, setState, useNow, useStore } from "./store";
import { NEIGHBORHOODS, type PersonaId, type State } from "./types";
import { Card, SectionTitle } from "./ui";
import { BusinessView } from "./views/Business";
import { activeDeals, happyHoursToday, inHood, isThirdSpace, upcomingEvents } from "./selectors";
import { formatTime, formatWhen } from "./time";
import { CommunityView, DealCard, DealsView, EventCard, EventsView, HappyHoursView, SpacesView, VenuesView } from "./views/Discover";
import { HostView, MySpaceView } from "./views/Roles";

const SECTIONS: Section[] = ["overview", "events", "deals", "happy", "spaces", "venues", "community", "business", "myspace", "host"];

function useSection(defaultSection: Section): [Section, (s: Section) => void] {
  const read = () => {
    const h = window.location.hash.slice(1) as Section;
    return SECTIONS.includes(h) ? h : defaultSection;
  };
  const [section, set] = useState<Section>(read);
  useEffect(() => {
    const onHash = () => set(read());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  });
  return [section, (s) => { window.location.hash = s; set(s); }];
}

function Header({ state }: { state: State }) {
  const p = state.persona ? personaOf(state.persona) : null;
  return (
    <header className="bg-chi-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <a href="#overview" className="flex items-center gap-2">
          <span className="text-2xl leading-none text-chi-red" aria-hidden>✶</span>
          <span className="text-lg font-bold">Chi-init</span>
          <span className="hidden text-sm text-chi-sky sm:inline">where Chicago goes to get LOCAL</span>
        </a>
        {p && (
          <div className="flex items-center gap-3 text-sm">
            <span data-testid="signed-in-as">{p.name} · {p.label}</span>
            <button className="rounded border border-white/30 px-2 py-1 hover:bg-white/10" onClick={() => setState((s) => ({ ...s, persona: null }))}>Switch</button>
          </div>
        )}
      </div>
      <div className="flex h-1"><div className="flex-1 bg-chi-sky" /><div className="flex-1 bg-white" /><div className="flex-1 bg-chi-sky" /></div>
    </header>
  );
}

function SignIn() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold">Sign in to Chi-init</h1>
      <p className="mt-1 text-zinc-600">Pick who you are today. (Demo: no password, your changes stay in this browser.)</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {PERSONAS.map((p) => (
          <button
            key={p.id}
            data-testid={`persona-${p.id}`}
            onClick={() => {
              setState((s) => ({ ...s, persona: p.id }));
              window.location.hash = p.home;
            }}
            className="rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-sm hover:border-chi-sky hover:bg-sky-50"
          >
            <p className="font-semibold">{p.label}</p>
            <p className="text-sm text-zinc-600">{p.blurb}</p>
          </button>
        ))}
      </div>
    </main>
  );
}

function Tiles({ state, now, go, persona }: { state: State; now: Date; go: (s: Section) => void; persona: PersonaId }) {
  const scope = { state, now };
  const tiles: { id: Section; label: string; value: string | number; hint: string }[] = [
    { id: "events", label: "Events", value: upcomingEvents(scope).length, hint: "coming up" },
    { id: "deals", label: "Deals", value: activeDeals(scope).length, hint: "active now" },
    { id: "happy", label: "Happy hours", value: happyHoursToday(scope).filter((x) => x.live).length, hint: "running now" },
    { id: "spaces", label: "Third spaces", value: state.businesses.filter((b) => inHood(state, b.neighborhood) && isThirdSpace(b)).length, hint: "wifi, outlets, quiet" },
    { id: "venues", label: "Venues", value: state.businesses.filter((b) => b.venue?.forRent && inHood(state, b.neighborhood)).length, hint: "spaces for rent" },
    { id: "community", label: "Community", value: state.organizers.length, hint: "groups and organizers" },
  ];
  const role: Partial<Record<PersonaId, { id: Section; label: string; hint: string }>> = {
    owner: { id: "business", label: "My business", hint: "claim, deals, live seats" },
    venue: { id: "myspace", label: "My space", hint: "rent out your space" },
    organizer: { id: "host", label: "Host an event", hint: "publish and find a venue" },
  };
  const r = role[persona];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
      {r && (
        <button onClick={() => go(r.id)} className="rounded-xl bg-chi-red p-4 text-left text-white shadow-sm hover:bg-red-700">
          <p className="text-sm font-semibold">{r.label}</p>
          <p className="text-xs text-white/80">{r.hint}</p>
        </button>
      )}
      {tiles.map((t) => (
        <button key={t.id} data-testid={`tile-${t.id}`} onClick={() => go(t.id)} className="rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-sm hover:border-chi-sky">
          <p className="text-2xl font-bold tabular-nums">{t.value}</p>
          <p className="text-sm font-semibold">{t.label}</p>
          <p className="text-xs text-zinc-500">{t.hint}</p>
        </button>
      ))}
    </div>
  );
}

function Overview({ state, now, go }: { state: State; now: Date; go: (s: Section) => void }) {
  const events = upcomingEvents({ state, now }).slice(0, 6);
  const deals = activeDeals({ state, now }).slice(0, 6);
  const hhToday = happyHoursToday({ state, now }).slice(0, 8);
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <SectionTitle action={<button className="text-sm underline decoration-chi-sky" onClick={() => go("events")}>All events</button>}>Events around you</SectionTitle>
        <div className="space-y-3" data-testid="overview-events">{events.length ? events.map((e) => <EventCard key={e.id} e={e} />) : <Card>No events yet.</Card>}</div>
      </section>
      <section>
        <SectionTitle action={<button className="text-sm underline decoration-chi-sky" onClick={() => go("deals")}>All deals</button>}>What's for sale</SectionTitle>
        <div className="space-y-3" data-testid="overview-deals">
          {deals.map(({ deal, business }) => <DealCard key={deal.id} deal={deal} business={business} now={now} />)}
          {hhToday.map(({ business, hh, live }) => (
            <Card key={business.id} testId="happy-today" className={live ? "border-l-4 border-l-chi-sky" : ""}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold leading-snug">{business.name}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${live ? "bg-sky-100 text-sky-800" : "bg-zinc-100 text-zinc-600"}`}>{live ? "Happy hour now" : `Today ${formatTime(hh.start)} to ${formatTime(hh.end)}`}</span>
              </div>
              <p className="text-sm text-zinc-600">{hh.deal}</p>
              <p className="text-xs text-zinc-500">{business.neighborhood}</p>
            </Card>
          ))}
          {!deals.length && !hhToday.length && <Card>No deals yet.</Card>}
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const state = useStore();
  const now = useNow();
  const home = state.persona ? personaOf(state.persona).home : "overview";
  const [section, go] = useSection(home);

  if (!state.persona) {
    return (
      <div className="flex min-h-screen flex-col"><Header state={state} /><SignIn /></div>
    );
  }
  const scope = { state, now };
  return (
    <div className="flex min-h-screen flex-col">
      <Header state={state} />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-500">Hi {personaOf(state.persona).name},</p>
            <h1 className="text-3xl font-bold">What are you looking for today?</h1>
          </div>
          <label className="text-sm">
            <span className="mr-2 text-zinc-500">Neighborhood</span>
            <select
              aria-label="Neighborhood"
              value={state.neighborhood}
              onChange={(e) => setState((s) => ({ ...s, neighborhood: e.target.value as State["neighborhood"] }))}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2"
            >
              <option value="All">All neighborhoods</option>
              {NEIGHBORHOODS.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <Tiles state={state} now={now} go={go} persona={state.persona} />
        <nav className="flex flex-wrap gap-2 text-sm" aria-label="Sections">
          {section !== "overview" && <button className="underline decoration-chi-sky" onClick={() => go("overview")}>← Overview</button>}
        </nav>
        {section === "overview" && <Overview state={state} now={now} go={go} />}
        {section === "events" && <EventsView {...scope} />}
        {section === "deals" && <DealsView {...scope} />}
        {section === "happy" && <HappyHoursView {...scope} />}
        {section === "spaces" && <SpacesView {...scope} />}
        {section === "venues" && <VenuesView {...scope} persona={state.persona} />}
        {section === "community" && <CommunityView {...scope} />}
        {section === "business" && <BusinessView state={state} now={now} />}
        {section === "myspace" && <MySpaceView state={state} />}
        {section === "host" && <HostView state={state} />}
      </main>
      <footer className="border-t border-zinc-200 py-4 text-center text-xs text-zinc-500">
        Listings researched from the web with Tavily on {formatWhen(RESEARCH_DATE, true)}. Check sources before you go. ·{" "}
        <a href="/programs/" className="underline">Owners: find city programs</a> ·{" "}
        <button className="underline" onClick={() => { if (confirm("Reset all demo data in this browser?")) resetDemo(); }}>Reset demo</button>
      </footer>
    </div>
  );
}
