"use client";

import { CalendarStarIcon, LightningIcon, MapPinIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { CATEGORIES, CATEGORY } from "@/lib/categories";
import { useStore } from "@/lib/store";
import {
  eventStart,
  fmtDay,
  fmtDays,
  fmtTime,
  isEventLive,
  isEventPast,
  isFlashLive,
  isSpecialLive,
  seatView,
  dateKey,
} from "@/lib/time";
import type { Business, CategoryId, EventItem } from "@/lib/types";
import { BusinessCard, BusinessHeader, mapsUrl } from "./BusinessCard";
import { Card, CardGrid } from "./Card";
import { CategoryBadge, Countdown, Pill, SEAT_COLOR, SeatMeter, Tags } from "./bits";
import type { Filters } from "./TopBar";

export interface ViewProps {
  now: number;
  filters: Filters;
  cat: CategoryId | null;
  setCat: (c: CategoryId | null) => void;
  clear: () => void;
}

function useFiltered({ now, filters, cat }: ViewProps) {
  const { businesses, events } = useStore();
  const q = filters.query.trim().toLowerCase();
  const list = businesses.filter((b) => {
    if (cat && b.category !== cat) return false;
    if (filters.hood && b.neighborhood !== filters.hood) return false;
    if (filters.hasRoom) {
      const v = seatView(b, now);
      if (v !== "open" && v !== "filling") return false;
    }
    if (!q) return true;
    const bizEvents = events.filter((e) => e.businessId === b.id);
    const hay = [
      b.name,
      b.neighborhood,
      b.blurb,
      CATEGORY[b.category].label,
      ...b.tags,
      ...b.specials.map((s) => `${s.title} ${s.deal}`),
      ...bizEvents.map((e) => `${e.title} ${e.host}`),
      b.flash?.text ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
  return { list, events, byId: new Map(businesses.map((b) => [b.id, b])) };
}

export function CategoryChips({
  cat,
  setCat,
  big = false,
}: {
  cat: CategoryId | null;
  setCat: (c: CategoryId | null) => void;
  big?: boolean;
}) {
  return (
    <ul className={`flex flex-wrap ${big ? "gap-4" : "gap-2"}`} aria-label="Filter by category">
      {CATEGORIES.map((c, i) => {
        const on = cat === c.id;
        return (
          <li key={c.id} className={big ? (i % 2 ? "tilt-r" : "tilt-l") : ""}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => setCat(on ? null : c.id)}
              className={`press flex items-center gap-2 rounded-2xl font-bold ${big ? "px-4 py-3 text-left" : "px-3 py-1.5 text-sm"}`}
              style={
                on || big
                  ? { background: c.color, color: "#0b0a12", opacity: cat && !on ? 0.45 : 1 }
                  : { background: "#1f1d2e" }
              }
            >
              <c.Icon size={big ? 30 : 18} weight={on ? "fill" : "duotone"} aria-hidden />
              <span>
                <span className={`block ${big ? "font-display text-lg leading-tight" : ""}`}>{c.label}</span>
                {big && <span className="block text-sm font-normal">{c.prompt}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Empty({ clear, text }: { clear: () => void; text: string }) {
  return (
    <div className="sticker rounded-3xl p-8 text-center [--accent:#b9b3cc]">
      <p className="font-display text-2xl font-bold">{text}</p>
      <p className="mt-1 text-haze">Try another neighborhood or turn off a filter.</p>
      <button type="button" onClick={clear} className="press mt-4 rounded-xl bg-sun px-4 py-2 font-bold text-line">
        Clear filters
      </button>
    </div>
  );
}

function SectionHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <h2 className="font-display text-4xl font-extrabold tracking-tight">{title}</h2>
      {children}
    </div>
  );
}

/* ---------------- Tonight ---------------- */

export function TonightView(props: ViewProps) {
  const { now, cat, setCat, clear } = props;
  const { list, events } = useFiltered(props);
  const flashCount = list.filter((b) => isFlashLive(b, now)).length;
  const roomCount = list.filter((b) => seatView(b, now) === "open").length;
  const today = dateKey(now);
  const tonightEvents = events.filter((e) => e.date === today && !isEventPast(e, now)).length;

  // Live things first: flash offers, then open seats.
  const score = (b: Business) =>
    (isFlashLive(b, now) ? 4 : 0) +
    (b.specials.some((s) => isSpecialLive(s, now)) ? 2 : 0) +
    (seatView(b, now) === "open" ? 1 : 0);
  const sorted = [...list].sort((a, z) => score(z) - score(a));

  return (
    <>
      <section className="mb-12 pt-4">
        <h1 className="max-w-4xl font-display text-5xl leading-[0.95] font-extrabold tracking-tight sm:text-7xl">
          What are you looking for today?
        </h1>
        <p className="mt-4 text-lg text-haze">
          Right now: {flashCount} flash {flashCount === 1 ? "offer" : "offers"}, {roomCount}{" "}
          {roomCount === 1 ? "place" : "places"} with open seats, and {tonightEvents}{" "}
          {tonightEvents === 1 ? "event" : "events"} tonight.
        </p>
        <div className="mt-8">
          <CategoryChips cat={cat} setCat={setCat} big />
        </div>
      </section>
      {sorted.length ? (
        <CardGrid>
          {sorted.map((b, i) => (
            <BusinessCard key={b.id} b={b} events={events} now={now} defaultSize={i === 0 ? "m" : "s"} />
          ))}
        </CardGrid>
      ) : (
        <Empty clear={clear} text="Nothing matches right now." />
      )}
    </>
  );
}

/* ---------------- Deals ---------------- */

export function DealsView(props: ViewProps) {
  const { now, cat, setCat, clear } = props;
  const { list } = useFiltered(props);
  const flashes = list.filter((b) => isFlashLive(b, now)).sort((a, z) => a.flash!.endsAt - z.flash!.endsAt);
  const specials = list
    .flatMap((b) => b.specials.map((s) => ({ b, s, live: isSpecialLive(s, now) })))
    .sort((a, z) => Number(z.live) - Number(a.live));

  return (
    <>
      <SectionHead title="Deals">
        <CategoryChips cat={cat} setCat={setCat} />
      </SectionHead>
      {!flashes.length && !specials.length && <Empty clear={clear} text="No deals match yet." />}
      <CardGrid>
        {flashes.map((b) => {
          const c = CATEGORY[b.category];
          return (
            <Card key={`f-${b.id}`} sizeKey={`flash:${b.id}`} accent={c.color} flashing label={`Flash offer at ${b.name}`}>
              {(size) => (
                <div className="flex flex-1 flex-col gap-3">
                  <p className="flex items-center gap-2 font-bold" style={{ color: c.color }}>
                    <LightningIcon size={20} weight="fill" aria-hidden />
                    Flash offer
                  </p>
                  <p className={`font-display leading-tight font-bold ${size === "s" ? "text-2xl" : "text-3xl"}`}>{b.flash!.text}</p>
                  <p className="text-haze">
                    {b.name}, {b.neighborhood}
                  </p>
                  <p className="mt-auto flex items-baseline gap-2">
                    <span className="text-4xl font-bold" style={{ color: c.color }}>
                      <Countdown ms={b.flash!.endsAt - now} />
                    </span>
                    <span className="text-haze">left</span>
                  </p>
                </div>
              )}
            </Card>
          );
        })}
        {specials.map(({ b, s, live }) => {
          const c = CATEGORY[b.category];
          return (
            <Card key={`s-${b.id}-${s.id}`} sizeKey={`special:${b.id}:${s.id}`} accent={c.color} label={`${s.title} at ${b.name}`}>
              {() => (
                <div className="flex flex-1 flex-col gap-3">
                  <div className="flex items-center gap-2 pr-8">
                    <CategoryBadge category={b.category} size={32} />
                    {live ? <Pill color={c.color} solid>Live now</Pill> : <Pill color="#b9b3cc">{fmtDays(s.days)}</Pill>}
                  </div>
                  <p className="font-display text-2xl leading-tight font-bold">{s.deal}</p>
                  <p className="text-haze">
                    <span className="font-bold text-cream">{s.title}</span> at {b.name}. {fmtDays(s.days)}, {fmtTime(s.start)} to{" "}
                    {fmtTime(s.end)}.
                  </p>
                </div>
              )}
            </Card>
          );
        })}
      </CardGrid>
    </>
  );
}

/* ---------------- Events ---------------- */

export function EventsView(props: ViewProps) {
  const { now, cat, setCat, clear } = props;
  const { list, events, byId } = useFiltered(props);
  const allowed = new Set(list.map((b) => b.id));
  const upcoming = events
    .filter((e) => allowed.has(e.businessId) && !isEventPast(e, now))
    .sort((a, z) => eventStart(a) - eventStart(z));
  const days = [...new Set(upcoming.map((e) => e.date))];

  return (
    <>
      <SectionHead title="Events">
        <CategoryChips cat={cat} setCat={setCat} />
      </SectionHead>
      {!upcoming.length && <Empty clear={clear} text="No upcoming events match." />}
      <div className="flex flex-col gap-10">
        {days.map((d) => (
          <section key={d} aria-label={fmtDay(d, now)}>
            <h3 className="mb-4 font-display text-2xl font-bold text-sky">{fmtDay(d, now)}</h3>
            <CardGrid>
              {upcoming
                .filter((e) => e.date === d)
                .map((e) => (
                  <EventCard key={e.id} e={e} b={byId.get(e.businessId)!} now={now} />
                ))}
            </CardGrid>
          </section>
        ))}
      </div>
    </>
  );
}

function EventCard({ e, b, now }: { e: EventItem; b: Business; now: number }) {
  const c = CATEGORY[b.category];
  const live = isEventLive(e, now);
  return (
    <Card sizeKey={`event:${e.id}`} accent="#4cc9f0" label={e.title}>
      {(size) => (
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            {live && <Pill color="#4cc9f0" solid>Happening now</Pill>}
            <Pill color={e.price === "Free" ? "#3ddc97" : "#ffd23f"}>{e.price}</Pill>
          </div>
          <h4 className="font-display text-2xl leading-tight font-bold">{e.title}</h4>
          <p className="flex items-center gap-2 font-bold">
            <CalendarStarIcon size={20} weight="duotone" className="text-sky" aria-hidden />
            {fmtTime(e.start)} to {fmtTime(e.end)}
          </p>
          <p className="flex items-start gap-2">
            <UsersThreeIcon size={20} weight="duotone" className="mt-0.5 shrink-0 text-sky" aria-hidden />
            <span>
              Hosted by <span className="font-bold">{e.host}</span>
              {!e.hostIsVenue && <span className="block text-sm text-haze">Independent host</span>}
            </span>
          </p>
          <a href={mapsUrl(b)} target="_blank" rel="noreferrer" className="mt-auto flex items-center gap-2 text-haze hover:text-cream">
            <MapPinIcon size={20} weight="duotone" style={{ color: c.color }} aria-hidden />
            <span>
              {b.name}, {b.neighborhood}
              {size !== "s" && <span className="block text-sm">{b.address}</span>}
            </span>
          </a>
        </div>
      )}
    </Card>
  );
}

/* ---------------- Spaces ---------------- */

export function SpacesView(props: ViewProps) {
  const { now, cat, setCat, clear } = props;
  const { list } = useFiltered(props);
  const order = { open: 0, filling: 1, full: 2, stale: 3, off: 4 };
  const tracked = list
    .filter((b) => seatView(b, now) !== "off")
    .sort((a, z) => order[seatView(a, now)] - order[seatView(z, now)]);

  return (
    <>
      <SectionHead title="Spaces with room">
        <CategoryChips cat={cat} setCat={setCat} />
      </SectionHead>
      {!tracked.length && <Empty clear={clear} text="No spaces match." />}
      <CardGrid>
        {tracked.map((b) => {
          const c = CATEGORY[b.category];
          const v = seatView(b, now);
          return (
            <Card key={b.id} sizeKey={`space:${b.id}`} accent={SEAT_COLOR[v]} label={`${b.name} availability`}>
              {(size) => (
                <div className="flex flex-1 flex-col gap-4">
                  <BusinessHeader b={b} size={size} />
                  <SeatMeter view={v} noun={c.seatNoun} updatedAgo={now - b.seats.updatedAt} big />
                  <p className="text-haze">Fits about {b.capacity} people. Open {b.hours}.</p>
                  <Tags tags={b.tags} showText />
                </div>
              )}
            </Card>
          );
        })}
      </CardGrid>
    </>
  );
}

/* ---------------- Stories ---------------- */

export function StoriesView(props: ViewProps) {
  const { cat, setCat, clear } = props;
  const { list } = useFiltered(props);
  const sorted = [...list].filter((b) => b.story).sort((a, z) => (a.since ?? 9999) - (z.since ?? 9999));

  return (
    <>
      <SectionHead title="Stories and legacy">
        <CategoryChips cat={cat} setCat={setCat} />
      </SectionHead>
      {!sorted.length && <Empty clear={clear} text="No stories match." />}
      <CardGrid>
        {sorted.map((b, i) => {
          const c = CATEGORY[b.category];
          return (
            <Card key={b.id} sizeKey={`story:${b.id}`} defaultSize={i === 0 ? "m" : "s"} accent="#ff5d8f" label={`Story of ${b.name}`}>
              {(size) => (
                <div className={`flex flex-1 flex-col gap-4 ${size !== "s" ? "md:grid md:grid-cols-[auto_1fr] md:gap-6" : ""}`}>
                  {b.since && (
                    <div className="flex items-baseline gap-2 md:flex-col md:gap-0">
                      <span className="text-sm font-bold text-haze">Since</span>
                      <span className="font-display text-6xl leading-none font-extrabold text-bubble [text-shadow:3px_3px_0_#0b0a12]">
                        {b.since}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col gap-4">
                    <div>
                      <h3 className="pr-8 font-display text-2xl font-extrabold">{b.name}</h3>
                      <p className="text-sm text-haze">
                        {c.label}, {b.neighborhood}
                      </p>
                    </div>
                    <p className="max-w-prose leading-relaxed">{b.story}</p>
                    {size !== "s" && b.milestones.length > 0 && (
                      <ol className="relative flex flex-col gap-3 border-l-[3px] border-bubble/60 pl-5">
                        {b.milestones.map((m) => (
                          <li key={m.year + m.text} className="relative">
                            <span className="absolute top-1.5 -left-[29px] size-3.5 rounded-full border-2 border-line bg-bubble" aria-hidden />
                            <span className="font-display font-bold text-bubble">{m.year}</span> {m.text}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </CardGrid>
    </>
  );
}
