import { useState } from "react";
import { activeDeals, happyHoursToday, inHood, isThirdSpace, upcomingEvents, type Scope } from "../selectors";
import { seatStatus, setState, uid } from "../store";
import { formatTime, formatWhen, minutesAgo, timeLeft } from "../time";
import type { Business, ChiEvent, Deal, PersonaId } from "../types";
import { btnCls, Card, Empty, inputCls, navyCls, SeatBadge, SectionTitle, SourceLink, Tag } from "../ui";

export function EventCard({ e }: { e: ChiEvent }) {
  return (
    <Card testId="event">
      <div className="flex items-start justify-between gap-2">
        <Tag tone="red">{e.category}</Tag>
        {e.source === "app" && <Tag tone="emerald">New on Chi-init</Tag>}
      </div>
      <p className="mt-2 font-semibold leading-snug">{e.title}</p>
      <p className="text-sm text-zinc-600">{formatWhen(e.startsAt, e.allDay)} · {e.venueName}</p>
      <p className="text-xs text-zinc-500">{e.neighborhood}{e.organizer ? ` · by ${e.organizer}` : ""}{e.price ? ` · ${e.price}` : ""}</p>
      {e.description && <p className="mt-1 text-sm text-zinc-700">{e.description}</p>}
      <div className="mt-2"><SourceLink url={e.sourceUrl} /></div>
    </Card>
  );
}

export function DealCard({ deal, business, now }: { deal: Deal; business: Business; now: Date }) {
  return (
    <Card testId="deal">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold leading-snug">{deal.title}</p>
        <Tag tone="sky">{timeLeft(deal.endsAt, now)}</Tag>
      </div>
      {deal.details && <p className="text-sm text-zinc-600">{deal.details}</p>}
      <p className="mt-1 text-xs text-zinc-500">{business.name} · {business.neighborhood}</p>
      <div className="mt-2 flex gap-3">
        {deal.source === "web" ? <SourceLink url={deal.sourceUrl} label="Found on the web: verify" /> : <Tag tone="emerald">Posted by the business</Tag>}
      </div>
    </Card>
  );
}

export function EventsView(scope: Scope) {
  const [cat, setCat] = useState("All");
  const events = upcomingEvents(scope);
  const cats = ["All", ...new Set(events.map((e) => e.category))];
  const shown = cat === "All" ? events : events.filter((e) => e.category === cat);
  return (
    <section>
      <SectionTitle count={shown.length}>Events around you</SectionTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        {cats.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1 text-xs ${c === cat ? "border-chi-navy bg-chi-navy text-white" : "border-zinc-300 bg-white"}`}>{c}</button>
        ))}
      </div>
      {shown.length === 0 ? <Empty>No upcoming events here yet.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="events-list">{shown.map((e) => <EventCard key={e.id} e={e} />)}</div>
      )}
    </section>
  );
}

export function DealsView(scope: Scope) {
  const deals = activeDeals(scope);
  return (
    <section>
      <SectionTitle count={deals.length}>What's for sale: deals near you</SectionTitle>
      {deals.length === 0 ? <Empty>No active deals here right now.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="deals-list">
          {deals.map(({ deal, business }) => <DealCard key={deal.id} deal={deal} business={business} now={scope.now} />)}
        </div>
      )}
    </section>
  );
}

export function HappyHoursView(scope: Scope) {
  const now = happyHoursToday(scope).filter((x) => x.live);
  const all = scope.state.businesses.filter((b) => inHood(scope.state, b.neighborhood) && b.happyHours.length);
  return (
    <section className="space-y-6">
      <div>
        <SectionTitle count={now.length}>Happy hour right now</SectionTitle>
        {now.length === 0 ? <Empty>Nothing running this minute. See the schedule below.</Empty> : (
          <div className="grid gap-3 sm:grid-cols-2">
            {now.map(({ business, hh }) => (
              <Card key={business.id} className="border-l-4 border-l-chi-sky">
                <p className="font-semibold">{business.name}</p>
                <p className="text-sm">{hh!.deal}</p>
                <p className="text-xs text-zinc-500">Until {formatTime(hh!.end)}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
      <div>
        <SectionTitle count={all.length}>Happy hour schedule</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {all.map((b) => (
            <Card key={b.id}>
              <p className="font-semibold">{b.name} <span className="text-xs font-normal text-zinc-500">· {b.neighborhood}</span></p>
              {b.happyHours.map((h, i) => (
                <p key={i} className="text-sm text-zinc-700">{formatTime(h.start)} to {formatTime(h.end)} · {h.deal}</p>
              ))}
              <SourceLink url={b.sourceUrl} />
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BusinessCard({ b, now }: { b: Business; now: Date }) {
  const status = seatStatus(b, now);
  return (
    <Card testId="space">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold leading-snug">{b.name}</p>
          <p className="text-xs capitalize text-zinc-500">{b.category} · {b.neighborhood}</p>
        </div>
        {b.claimedBy && <Tag tone="emerald">Claimed</Tag>}
      </div>
      {b.description && <p className="mt-1 text-sm text-zinc-700">{b.description}</p>}
      <div className="mt-2 flex flex-wrap gap-1">
        {b.amenities.wifi && <Tag>Wifi</Tag>}
        {b.amenities.outlets && <Tag>Outlets</Tag>}
        {b.amenities.quiet && <Tag>Quiet</Tag>}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <SeatBadge status={status} open={b.openSeats} max={b.maxOccupancy} />
        {b.seatsUpdatedAt && status.tone !== "gray" && <span className="text-xs text-zinc-400">{minutesAgo(b.seatsUpdatedAt, now)} min ago</span>}
      </div>
      <p className="mt-2 text-xs text-zinc-500">{b.address}{b.hours ? ` · ${b.hours}` : ""}</p>
      <div className="mt-1 flex gap-3">
        <SourceLink url={b.website} label="Website" />
        <SourceLink url={b.sourceUrl} />
      </div>
    </Card>
  );
}

export function SpacesView(scope: Scope) {
  const [f, setF] = useState({ wifi: false, outlets: false, quiet: false, seats: false });
  const spaces = scope.state.businesses
    .filter((b) => inHood(scope.state, b.neighborhood))
    .filter(isThirdSpace)
    .filter((b) => (!f.wifi || b.amenities.wifi) && (!f.outlets || b.amenities.outlets) && (!f.quiet || b.amenities.quiet))
    .filter((b) => !f.seats || seatStatus(b, scope.now).tone === "green" || seatStatus(b, scope.now).tone === "amber");
  const toggle = (k: keyof typeof f, label: string) => (
    <label className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-sm ${f[k] ? "border-chi-navy bg-chi-navy text-white" : "border-zinc-300 bg-white"}`}>
      <input type="checkbox" className="sr-only" checked={f[k]} onChange={() => setF({ ...f, [k]: !f[k] })} />
      {label}
    </label>
  );
  return (
    <section>
      <SectionTitle count={spaces.length}>Third spaces: welcoming spots outside home and work</SectionTitle>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filters">
        {toggle("wifi", "Wifi")}
        {toggle("outlets", "Outlets")}
        {toggle("quiet", "Quiet")}
        {toggle("seats", "Seats open now")}
      </div>
      {spaces.length === 0 ? <Empty>No spots match all of those filters here. Try fewer filters or another neighborhood.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="spaces-list">{spaces.map((b) => <BusinessCard key={b.id} b={b} now={scope.now} />)}</div>
      )}
    </section>
  );
}

export function VenuesView({ state, persona }: Scope & { persona: PersonaId }) {
  const venues = state.businesses.filter((b) => b.venue?.forRent && inHood(state, b.neighborhood));
  const [open, setOpen] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  return (
    <section>
      <SectionTitle count={venues.length}>Spaces for rent</SectionTitle>
      {sent && <p role="status" className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Request sent to {sent}.</p>}
      {venues.length === 0 ? <Empty>No spaces listed here yet.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="venues-list">
          {venues.map((b) => (
            <Card key={b.id} testId="venue">
              <p className="font-semibold">{b.name}</p>
              <p className="text-xs text-zinc-500">{b.neighborhood}{b.address ? ` · ${b.address}` : ""}</p>
              <p className="mt-1 text-sm">{b.venue!.spaceType}{b.venue!.capacity ? ` · up to ${b.venue!.capacity}` : ""}</p>
              {b.venue!.amenities.length > 0 && <p className="text-xs text-zinc-500">{b.venue!.amenities.join(", ")}</p>}
              {b.venue!.priceNote && <p className="text-xs text-zinc-700">{b.venue!.priceNote}</p>}
              <div className="mt-2 flex items-center justify-between">
                <SourceLink url={b.sourceUrl ?? b.website} />
                {persona === "organizer" && <button className={btnCls} onClick={() => setOpen(open === b.id ? null : b.id)}>Request to book</button>}
              </div>
              {open === b.id && (
                <form
                  className="mt-3 space-y-2"
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    const fd = new FormData(ev.currentTarget);
                    setState((s) => ({
                      ...s,
                      requests: [...s.requests, {
                        id: uid("r"), businessId: b.id, eventTitle: String(fd.get("title")), date: String(fd.get("date")),
                        headcount: Number(fd.get("headcount")) || 0, message: String(fd.get("message") ?? ""), createdAt: new Date().toISOString(),
                      }],
                    }));
                    setOpen(null);
                    setSent(b.name);
                  }}
                >
                  <input name="title" required placeholder="Event name" className={inputCls} />
                  <div className="grid grid-cols-2 gap-2">
                    <input name="date" type="date" required className={inputCls} />
                    <input name="headcount" type="number" min={1} placeholder="Headcount" className={inputCls} />
                  </div>
                  <textarea name="message" rows={2} placeholder="Message to the venue" className={inputCls} />
                  <button className={navyCls}>Send request</button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

export function CommunityView({ state }: Scope) {
  const orgs = state.organizers.filter((o) => state.neighborhood === "All" || o.neighborhood.includes(state.neighborhood) || /citywide|chicago/i.test(o.neighborhood));
  return (
    <section>
      <SectionTitle count={orgs.length}>Organizers and community groups to partner with</SectionTitle>
      {orgs.length === 0 ? <Empty>No groups listed here yet.</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((o) => (
            <Card key={o.id}>
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{o.name}</p>
                <Tag>{o.kind}</Tag>
              </div>
              <p className="text-xs text-zinc-500">{o.neighborhood}</p>
              <p className="mt-1 text-sm text-zinc-700">{o.focus}</p>
              <div className="mt-2 flex gap-3"><SourceLink url={o.website} label="Website" /><SourceLink url={o.sourceUrl} /></div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
