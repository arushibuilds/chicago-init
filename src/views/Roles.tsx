import { useState } from "react";
import { setState, uid } from "../store";
import { chicagoToUtc, formatWhen } from "../time";
import { NEIGHBORHOODS, type Neighborhood, type State } from "../types";
import { Card, Empty, inputCls, primaryCls, SectionTitle, Tag } from "../ui";
import { EventCard } from "./Discover";

/** Venue owner: list a space for rent and see booking requests. */
export function MySpaceView({ state }: { state: State }) {
  const mine = state.businesses.filter((b) => b.venue?.listedBy === "venue");
  const requests = state.requests.filter((r) => mine.some((b) => b.id === r.businessId));
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-8">
      <section>
        <SectionTitle>Rent out your space</SectionTitle>
        <Card>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const get = (k: string) => String(fd.get(k) ?? "").trim();
              setState((s) => ({
                ...s,
                businesses: [...s.businesses, {
                  id: uid("b"), name: get("name"), neighborhood: get("neighborhood") as Neighborhood, address: get("address"), category: "venue",
                  description: get("description"), source: "app", amenities: { wifi: fd.has("wifi"), outlets: false, quiet: false }, claimedBy: "venue",
                  maxOccupancy: null, openSeats: null, seatsUpdatedAt: null, happyHours: [],
                  venue: { spaceType: get("spaceType"), capacity: Number(get("capacity")) || null, amenities: get("amenities").split(",").map((a) => a.trim()).filter(Boolean), priceNote: get("price"), forRent: true, listedBy: "venue" },
                }],
              }));
              setSaved(true);
              e.currentTarget.reset();
            }}
          >
            <label className="text-sm font-medium">Space name<input name="name" required className={inputCls} /></label>
            <label className="text-sm font-medium">Neighborhood<select name="neighborhood" className={inputCls}>{NEIGHBORHOODS.map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="text-sm font-medium">Address<input name="address" className={inputCls} /></label>
            <label className="text-sm font-medium">Type of space<input name="spaceType" required placeholder="Back room, loft, rooftop" className={inputCls} /></label>
            <label className="text-sm font-medium">Capacity<input name="capacity" type="number" min={1} className={inputCls} /></label>
            <label className="text-sm font-medium">Price<input name="price" placeholder="$75/hour, 2 hour minimum" className={inputCls} /></label>
            <label className="text-sm font-medium sm:col-span-2">Amenities (comma separated)<input name="amenities" placeholder="Projector, sound system, kitchen" className={inputCls} /></label>
            <label className="text-sm font-medium sm:col-span-2">Description<textarea name="description" rows={2} className={inputCls} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="wifi" /> Wifi</label>
            <button className={`${primaryCls} sm:justify-self-end`}>List my space</button>
          </form>
          {saved && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Listed. Organizers can now find and request it.</p>}
        </Card>
      </section>

      <section>
        <SectionTitle count={mine.length}>Your listed spaces</SectionTitle>
        {mine.length === 0 ? <Empty>No spaces listed yet.</Empty> : (
          <div className="grid gap-3 sm:grid-cols-2" data-testid="my-spaces">
            {mine.map((b) => (
              <Card key={b.id}>
                <p className="font-semibold">{b.name}</p>
                <p className="text-sm">{b.venue!.spaceType}{b.venue!.capacity ? ` · up to ${b.venue!.capacity}` : ""} · {b.neighborhood}</p>
                <p className="text-xs text-zinc-500">{b.venue!.priceNote}</p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle count={requests.length}>Booking requests</SectionTitle>
        {requests.length === 0 ? <Empty>Requests from organizers show up here.</Empty> : (
          <div className="space-y-2" data-testid="requests">
            {requests.map((r) => (
              <Card key={r.id}>
                <p className="font-medium">{r.eventTitle} <span className="text-sm font-normal text-zinc-500">· {r.date} · {r.headcount || "?"} people</span></p>
                <p className="text-xs text-zinc-500">For {state.businesses.find((b) => b.id === r.businessId)?.name}</p>
                {r.message && <p className="text-sm">{r.message}</p>}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** Organizer: host an event at a listed venue or an independent location. */
export function HostView({ state }: { state: State }) {
  const venues = state.businesses.filter((b) => b.venue?.forRent);
  const mine = state.events.filter((e) => e.source === "app").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const [where, setWhere] = useState("");
  const [done, setDone] = useState(false);
  return (
    <div className="space-y-8">
      <section>
        <SectionTitle>Host an event</SectionTitle>
        <Card>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const get = (k: string) => String(fd.get(k) ?? "").trim();
              const venue = venues.find((v) => v.id === get("venue"));
              const time = get("time");
              setState((s) => ({
                ...s,
                events: [...s.events, {
                  id: uid("e"), title: get("title"), category: get("category"), description: get("description"), price: get("price") || "Free",
                  neighborhood: (venue?.neighborhood ?? get("neighborhood")) as Neighborhood, venueName: venue?.name ?? get("place"),
                  businessId: venue?.id ?? null, organizer: "Jordan (you)", startsAt: chicagoToUtc(get("date"), time || "00:00").toISOString(),
                  allDay: !time, source: "app",
                }],
              }));
              setDone(true);
              e.currentTarget.reset();
              setWhere("");
            }}
          >
            <label className="text-sm font-medium sm:col-span-2">Event title<input name="title" required maxLength={100} className={inputCls} /></label>
            <label className="text-sm font-medium">Where
              <select name="venue" value={where} onChange={(e) => setWhere(e.target.value)} className={inputCls}>
                <option value="">Independent location (I have a space)</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.neighborhood}</option>)}
              </select>
            </label>
            {where === "" ? (
              <div className="grid grid-cols-2 gap-2">
                <label className="text-sm font-medium">Place name<input name="place" required className={inputCls} /></label>
                <label className="text-sm font-medium">Neighborhood<select name="neighborhood" className={inputCls}>{NEIGHBORHOODS.map((n) => <option key={n}>{n}</option>)}</select></label>
              </div>
            ) : <div />}
            <label className="text-sm font-medium">Date<input name="date" type="date" required className={inputCls} /></label>
            <label className="text-sm font-medium">Start time<input name="time" type="time" className={inputCls} /></label>
            <label className="text-sm font-medium">Category
              <select name="category" className={inputCls}>{["Community", "Music", "Market", "Food", "Arts", "Workshop", "Fitness", "Family"].map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="text-sm font-medium">Price<input name="price" placeholder="Free" className={inputCls} /></label>
            <label className="text-sm font-medium sm:col-span-2">Details<textarea name="description" rows={3} maxLength={500} className={inputCls} /></label>
            <button className={`${primaryCls} sm:justify-self-start`}>Publish event</button>
          </form>
          {done && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Published. Residents nearby can see it now.</p>}
        </Card>
      </section>
      <section>
        <SectionTitle count={mine.length}>Events you're hosting</SectionTitle>
        {mine.length === 0 ? <Empty>Nothing published yet.</Empty> : <div className="grid gap-3 sm:grid-cols-2">{mine.map((e) => <EventCard key={e.id} e={e} />)}</div>}
        <p className="mt-2 text-xs text-zinc-400"><Tag>Tip</Tag> Need a space? Open Venues to request one. {mine[0] && `Next up: ${formatWhen(mine[0].startsAt, mine[0].allDay)}`}</p>
      </section>
    </div>
  );
}
