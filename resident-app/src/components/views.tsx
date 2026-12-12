"use client";

import { CalendarStarIcon, FunnelSimpleIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useState, type CSSProperties } from "react";
import { CATEGORY, FILTER_TAGS, INTENT, INTENTS, NEIGHBORHOODS } from "@/lib/categories";
import { go, openPlace, useSaved } from "@/lib/store";
import { eventStart, fmtDay, fmtTime, hasRoom, isEventLive, isEventPast, isFlashLive } from "@/lib/time";
import type { Business, EventItem, Intent } from "@/lib/types";
import { Chip, Pill, TagIcon } from "./bits";
import { PlaceCard } from "./PlaceCard";

export interface Filters {
  query: string;
  intent: Intent | null;
  hood: string;
  tags: string[];
  hasRoom: boolean;
  free: boolean;
  group: boolean;
}

export const EMPTY_FILTERS: Filters = { query: "", intent: null, hood: "", tags: [], hasRoom: false, free: false, group: false };

export function applyFilters(list: Business[], f: Filters, now: number) {
  const q = f.query.trim().toLowerCase();
  return list
    .filter((b) => !f.intent || b.space.goodFor.includes(f.intent))
    .filter((b) => !f.hood || b.neighborhood === f.hood)
    .filter((b) => f.tags.every((t) => b.tags.includes(t)))
    .filter((b) => !f.hasRoom || hasRoom(b, now))
    .filter((b) => !f.free || b.space.costToStay === "free")
    .filter((b) => !f.group || b.space.groupFriendly)
    .filter((b) => !q || `${b.name} ${b.neighborhood} ${b.blurb} ${b.tags.join(" ")}`.toLowerCase().includes(q))
    .sort((a, z) => rank(z, now) - rank(a, now));
}

/** Places with room and live offers float to the top. */
function rank(b: Business, now: number) {
  return (hasRoom(b, now) ? 2 : 0) + (isFlashLive(b, now) ? 1 : 0);
}

const Heading = ({ children }: { children: React.ReactNode }) => (
  <h2 className="font-display text-2xl font-extrabold">{children}</h2>
);

// ---------- Home ----------

export function HomeView({
  businesses,
  now,
  pickIntent,
}: {
  businesses: Business[];
  now: number;
  pickIntent: (i: Intent) => void;
}) {
  const roomNow = businesses.filter((b) => hasRoom(b, now)).slice(0, 3);
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="ask">
        <h1 id="ask" className="font-display text-4xl leading-[1.05] font-extrabold text-balance">
          Where to <span className="text-sun">be</span> today?
        </h1>
        <p className="mt-2 text-haze">Third spaces around Chicago. Not home, not work, somewhere good.</p>
        <ul className="mt-6 grid grid-cols-2 gap-4">
          {INTENTS.map((i, n) => (
            <li key={i.id} className={n === INTENTS.length - 1 ? "col-span-2" : ""}>
              <button
                type="button"
                onClick={() => pickIntent(i.id)}
                style={{ "--accent": i.color } as CSSProperties}
                className={`sticker press-sticker flex h-full w-full flex-col items-start gap-2 rounded-2xl p-4 text-left ${n % 2 ? "tilt-r" : "tilt-l"}`}
              >
                <span className="grid size-11 place-items-center rounded-full border-[2.5px] border-line text-line" style={{ background: i.color }}>
                  <i.Icon size={24} weight="duotone" aria-hidden />
                </span>
                <span className="font-display text-lg leading-tight font-extrabold">{i.label}</span>
                <span className="text-sm text-haze">{i.prompt}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {roomNow.length > 0 && (
        <section aria-labelledby="room" className="flex flex-col gap-4">
          <Heading>
            <span id="room">Room right now</span>
          </Heading>
          {roomNow.map((b) => (
            <PlaceCard key={b.id} b={b} now={now} />
          ))}
          <button type="button" onClick={() => go("explore")} className="press self-start rounded-xl bg-sun px-4 py-2.5 font-bold text-line">
            See all places
          </button>
        </section>
      )}
    </div>
  );
}

// ---------- Explore ----------

export function ExploreView({
  businesses,
  now,
  filters,
  setFilters,
}: {
  businesses: Business[];
  now: number;
  filters: Filters;
  setFilters: (f: Filters) => void;
}) {
  const [open, setOpen] = useState(false);
  const results = applyFilters(businesses, filters, now);
  const set = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });
  const toggleTag = (t: string) =>
    set({ tags: filters.tags.includes(t) ? filters.tags.filter((x) => x !== t) : [...filters.tags, t] });
  const activeCount =
    filters.tags.length + (filters.hood ? 1 : 0) + (filters.hasRoom ? 1 : 0) + (filters.free ? 1 : 0) + (filters.group ? 1 : 0);

  return (
    <div className="flex flex-col gap-5">
      <label className="flex min-h-12 items-center gap-2 rounded-2xl border-[2.5px] border-line bg-plum px-3 shadow-hard">
        <MagnifyingGlassIcon size={20} weight="bold" className="text-haze" aria-hidden />
        <span className="sr-only">Search places</span>
        <input
          type="search"
          value={filters.query}
          onChange={(e) => set({ query: e.target.value })}
          placeholder="Search name, neighborhood, vibe"
          className="w-full bg-transparent py-2 outline-none placeholder:text-haze"
        />
      </label>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="What are you looking for">
        {INTENTS.map((i) => (
          <Chip key={i.id} on={filters.intent === i.id} color={i.color} onClick={() => set({ intent: filters.intent === i.id ? null : i.id })}>
            <i.Icon size={18} weight="bold" aria-hidden />
            {i.label}
          </Chip>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-haze" role="status">
          {results.length} {results.length === 1 ? "place" : "places"}
          {filters.intent ? ` to ${INTENT[filters.intent].label.toLowerCase()}` : ""}
          {filters.hood ? ` in ${filters.hood}` : ""}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-plum-2 px-3 font-bold"
        >
          <FunnelSimpleIcon size={18} weight="bold" aria-hidden />
          Filters{activeCount ? ` (${activeCount})` : ""}
        </button>
      </div>

      <div className="flex flex-col gap-5">
        {results.map((b) => (
          <PlaceCard key={b.id} b={b} now={now} />
        ))}
        {results.length === 0 && (
          <div className="sticker rounded-2xl p-6 text-center">
            <p className="font-display text-xl font-bold">Nothing matches all of that.</p>
            <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="press mt-4 rounded-xl bg-sun px-4 py-2 font-bold text-line">
              Clear filters
            </button>
          </div>
        )}
      </div>

      {open && (
        <FilterSheet
          filters={filters}
          set={set}
          toggleTag={toggleTag}
          clear={() => setFilters({ ...EMPTY_FILTERS, query: filters.query, intent: filters.intent })}
          close={() => setOpen(false)}
          count={results.length}
        />
      )}
    </div>
  );
}

function FilterSheet({
  filters,
  set,
  toggleTag,
  clear,
  close,
  count,
}: {
  filters: Filters;
  set: (p: Partial<Filters>) => void;
  toggleTag: (t: string) => void;
  clear: () => void;
  close: () => void;
  count: number;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-line/70" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="filters-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Escape" && close()}
        className="pb-safe mx-auto max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-t-[2rem] border-[3px] border-b-0 border-line bg-plum px-5 pt-5"
      >
        <div className="flex items-center justify-between">
          <h2 id="filters-title" className="font-display text-2xl font-extrabold">
            Filters
          </h2>
          <button type="button" onClick={close} aria-label="Close filters" className="grid size-11 place-items-center rounded-full hover:bg-plum-2" autoFocus>
            <XIcon size={22} weight="bold" />
          </button>
        </div>

        <h3 className="mt-5 mb-2 font-bold text-haze">Right now</h3>
        <div className="flex flex-wrap gap-2">
          <Chip on={filters.hasRoom} color="#3ddc97" onClick={() => set({ hasRoom: !filters.hasRoom })}>
            Has room
          </Chip>
          <Chip on={filters.free} color="#3ddc97" onClick={() => set({ free: !filters.free })}>
            Free to sit
          </Chip>
          <Chip on={filters.group} color="#ff6b4a" onClick={() => set({ group: !filters.group })}>
            Fits a group
          </Chip>
        </div>

        <h3 className="mt-5 mb-2 font-bold text-haze">Amenities</h3>
        <div className="flex flex-wrap gap-2">
          {FILTER_TAGS.map((t) => (
            <Chip key={t} on={filters.tags.includes(t)} color="#4cc9f0" onClick={() => toggleTag(t)}>
              <TagIcon tag={t} />
              {t}
            </Chip>
          ))}
        </div>

        <h3 className="mt-5 mb-2 font-bold text-haze">Neighborhood</h3>
        <div className="flex flex-wrap gap-2">
          {NEIGHBORHOODS.map((h) => (
            <Chip key={h} on={filters.hood === h} color="#ffd23f" onClick={() => set({ hood: filters.hood === h ? "" : h })}>
              {h}
            </Chip>
          ))}
        </div>

        <div className="sticky bottom-0 mt-6 flex gap-3 bg-plum py-4">
          <button type="button" onClick={clear} className="press min-h-12 flex-1 rounded-xl bg-plum-2 font-bold">
            Clear
          </button>
          <button type="button" onClick={close} className="press min-h-12 flex-[2] rounded-xl bg-sun font-bold text-line">
            Show {count} {count === 1 ? "place" : "places"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Events ----------

export function EventsView({ businesses, events, now }: { businesses: Business[]; events: EventItem[]; now: number }) {
  const byId = Object.fromEntries(businesses.map((b) => [b.id, b]));
  const upcoming = events.filter((e) => !isEventPast(e, now)).sort((a, z) => eventStart(a) - eventStart(z));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">What&apos;s on</h1>
      <p className="-mt-3 text-haze">Events at third spaces this week. A good way to meet people.</p>
      {upcoming.map((e) => {
        const b = byId[e.businessId];
        const color = b ? CATEGORY[b.category].color : "#ffd23f";
        const live = isEventLive(e, now);
        return (
          <article key={e.id} style={{ "--accent": color } as CSSProperties} className="sticker flex flex-col gap-2 rounded-2xl p-4">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              {live ? <Pill color={color} solid>Happening now</Pill> : <Pill color={color}>{fmtDay(e.date, now)}</Pill>}
              <span className="text-haze">
                {fmtTime(e.start)} to {fmtTime(e.end)} · {e.price}
              </span>
            </p>
            <h2 className="flex items-start gap-2 font-display text-xl leading-tight font-extrabold">
              <CalendarStarIcon size={22} weight="duotone" className="mt-0.5 shrink-0" style={{ color }} aria-hidden />
              {e.title}
            </h2>
            <p className="text-sm text-haze">Hosted by {e.host}</p>
            {b && (
              <button type="button" onClick={() => openPlace(b.id)} className="press mt-1 self-start rounded-xl bg-plum-2 px-3 py-2 font-bold">
                At {b.name}, {b.neighborhood}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}

// ---------- Saved ----------

export function SavedView({ businesses, now }: { businesses: Business[]; now: number }) {
  const ids = useSaved();
  const saved = ids.map((id) => businesses.find((b) => b.id === id)).filter((b): b is Business => !!b);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">Saved</h1>
      {saved.length === 0 ? (
        <div className="sticker rounded-2xl p-6">
          <p className="font-display text-xl font-bold">No saved places yet.</p>
          <p className="mt-1 text-haze">Tap the bookmark on any place to keep it here. Saved places stay on this phone.</p>
          <button type="button" onClick={() => go("explore")} className="press mt-4 rounded-xl bg-sun px-4 py-2 font-bold text-line">
            Find a place
          </button>
        </div>
      ) : (
        saved.map((b) => <PlaceCard key={b.id} b={b} now={now} />)
      )}
    </div>
  );
}
