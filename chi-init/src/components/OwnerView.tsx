"use client";

import {
  CalendarStarIcon,
  HandshakeIcon,
  LightningIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  ScrollIcon,
  SignOutIcon,
  TagIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { AMENITY_TAGS, CATEGORIES, CATEGORY, NEIGHBORHOODS } from "@/lib/categories";
import { useStore } from "@/lib/store";
import type { EntityProfile, PartnerLead } from "@/lib/tavily";
import { DAY_NAMES, dateKey, fmtAgo, fmtDay, fmtDays, fmtTime, isEventPast, isFlashLive, seatView, eventStart } from "@/lib/time";
import type { Business, CategoryId } from "@/lib/types";
import { BusinessCard } from "./BusinessCard";
import { Card, CardGrid } from "./Card";
import { Countdown, SEAT_COLOR, TagIcon as AmenityIcon } from "./bits";

const field =
  "w-full rounded-xl border-[2.5px] border-line bg-ink px-3 py-2 text-cream placeholder:text-haze/60 outline-none focus:border-sun";
const btn = "press inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-bold";

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-bold text-haze">
      {text}
      {children}
    </label>
  );
}

function CardTitle({ icon: I, children, color }: { icon: typeof TagIcon; children: React.ReactNode; color: string }) {
  return (
    <h3 className="flex items-center gap-2 pr-8 font-display text-2xl font-extrabold">
      <I size={26} weight="duotone" style={{ color }} aria-hidden />
      {children}
    </h3>
  );
}

async function callTavily<T>(body: object): Promise<{ linked: boolean; data: T }> {
  if (process.env.NEXT_PUBLIC_STATIC === "1") {
    // Static hosting (GitHub Pages) has no server, so run the placeholder here.
    // It holds no secrets. Real Tavily calls must go through the server route.
    const { tavilyEntity, tavilyResearch } = await import("@/lib/tavily");
    const b = body as { mode: string; name: string; neighborhood: string; category: CategoryId };
    const r = b.mode === "entity" ? await tavilyEntity(b.name, b.neighborhood) : await tavilyResearch(b.neighborhood, b.category);
    return r as { linked: boolean; data: T };
  }
  const res = await fetch("/api/tavily", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Search failed.");
  return json;
}

function slug(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "my-business"
  ) + "-" + Math.random().toString(36).slice(2, 6);
}

/* ---------------- Onboarding: 3 steps ---------------- */

function Onboarding() {
  const { businesses, createBusiness, claimBusiness } = useStore();
  const [name, setName] = useState("");
  const [hood, setHood] = useState("");
  const [draft, setDraft] = useState<EntityProfile | null>(null);
  const [linked, setLinked] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [claimId, setClaimId] = useState("");

  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await callTavily<EntityProfile>({ mode: "entity", name, neighborhood: hood });
      setDraft(r.data);
      setLinked(r.linked);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const publish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const b: Business = {
      id: slug(draft.name),
      name: draft.name,
      category: draft.category,
      neighborhood: draft.neighborhood || "Chicago",
      address: draft.address,
      hours: draft.hours || "Hours not set",
      since: draft.since,
      blurb: draft.blurb,
      story: "",
      milestones: [],
      tags: [],
      capacity: 20,
      seats: { status: "open", updatedAt: Date.now() },
      specials: [],
      claimed: true,
    };
    createBusiness(b);
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[3fr_2fr]">
      <section className="sticker rounded-[2rem] p-6 sm:p-8 [--accent:#ffd23f]">
        <h1 className="font-display text-4xl leading-tight font-extrabold sm:text-5xl">Put your business on Chi-init</h1>
        <p className="mt-2 text-haze">Free for Chicago small businesses. Takes about two minutes.</p>

        {!draft ? (
          <form onSubmit={find} className="mt-6 flex flex-col gap-4">
            <Label text="Business name">
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Two Flat Coffee" required />
            </Label>
            <Label text="Neighborhood">
              <select className={field} value={hood} onChange={(e) => setHood(e.target.value)}>
                <option value="">Pick one</option>
                {NEIGHBORHOODS.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </Label>
            {error && <p className="font-bold text-tomato">{error}</p>}
            <button className={`${btn} bg-sun text-line`} disabled={busy}>
              <MagnifyingGlassIcon size={20} weight="bold" aria-hidden />
              {busy ? "Searching the web" : "Find my business"}
            </button>
            <p className="text-sm text-haze">We look you up on the web and fill in what we can. You check every field.</p>
          </form>
        ) : (
          <form onSubmit={publish} className="mt-6 flex flex-col gap-4">
            {!linked && (
              <p className="rounded-xl border-2 border-dashed border-haze/50 p-3 text-sm text-haze">
                Web lookup is not linked yet, so only the basics are filled in. Add a Tavily key to fill more.
              </p>
            )}
            <Label text="Business name">
              <input className={field} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            </Label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Label text="Category">
                <select
                  className={field}
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value as CategoryId })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Neighborhood">
                <select className={field} value={draft.neighborhood} onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })}>
                  <option value="">Pick one</option>
                  {NEIGHBORHOODS.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </Label>
              <Label text="Address">
                <input className={field} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} placeholder="2611 N Milwaukee Ave" />
              </Label>
              <Label text="Hours">
                <input className={field} value={draft.hours} onChange={(e) => setDraft({ ...draft, hours: e.target.value })} placeholder="7am to 9pm" />
              </Label>
              <Label text="Open since (year)">
                <input
                  className={field}
                  type="number"
                  min={1830}
                  max={new Date().getFullYear()}
                  value={draft.since ?? ""}
                  onChange={(e) => setDraft({ ...draft, since: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="1987"
                />
              </Label>
            </div>
            <Label text="One line about you">
              <input className={field} value={draft.blurb} maxLength={100} onChange={(e) => setDraft({ ...draft, blurb: e.target.value })} />
            </Label>
            <div className="flex flex-wrap gap-3">
              <button className={`${btn} bg-sun text-line`}>Publish</button>
              <button type="button" onClick={() => setDraft(null)} className={`${btn} bg-plum-2`}>
                Start over
              </button>
            </div>
          </form>
        )}
      </section>

      <aside className="flex flex-col gap-6">
        <section className="sticker rounded-3xl p-6 [--accent:#3ddc97]">
          <h2 className="font-display text-2xl font-extrabold">Already listed?</h2>
          <p className="mt-1 text-haze">We built profiles for some neighborhood spots. Claim yours to manage it.</p>
          <div className="mt-4 flex flex-col gap-3">
            <select className={field} value={claimId} onChange={(e) => setClaimId(e.target.value)} aria-label="Pick your business">
              <option value="">Pick your business</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.claimed ? "" : " (unclaimed)"}
                </option>
              ))}
            </select>
            <button type="button" disabled={!claimId} onClick={() => claimBusiness(claimId)} className={`${btn} bg-mint text-line disabled:opacity-50`}>
              Claim and manage
            </button>
            <p className="text-sm text-haze">Demo only. Real claims will verify by phone or business email.</p>
          </div>
        </section>
        <section className="sticker rounded-3xl p-6 [--accent:#4cc9f0]">
          <h2 className="font-display text-2xl font-extrabold">Your daily routine</h2>
          <ol className="mt-3 flex flex-col gap-2">
            <li>1. Tap your seat status when the room changes.</li>
            <li>2. Post a flash offer when it is slow.</li>
            <li>3. That is it. Locals see it live.</li>
          </ol>
        </section>
      </aside>
    </div>
  );
}

/* ---------------- Dashboard ---------------- */

function SeatCard({ b, now }: { b: Business; now: number }) {
  const { cycleSeat, setSeat } = useStore();
  const cat = CATEGORY[b.category];
  const v = seatView(b, now);
  const text = { open: "Open", filling: "Filling up", full: "Full", stale: "Not updated", off: "Off" }[v];
  return (
    <Card sizeKey="owner:seats" accent={SEAT_COLOR[v]} label="Seat status">
      {() => (
        <div className="flex flex-1 flex-col gap-4">
          <h3 className="pr-8 font-display text-2xl font-extrabold">{cat.seatNoun}</h3>
          {v === "off" ? (
            <>
              <p className="text-haze">You are not sharing availability.</p>
              <button type="button" onClick={() => setSeat(b.id, "open")} className={`${btn} bg-mint text-line`}>
                Turn on
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => cycleSeat(b.id)}
                className="press flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-4 py-6 text-line"
                style={{ background: SEAT_COLOR[v] }}
                aria-label={`${cat.seatNoun} are ${text}. Tap to change.`}
              >
                <span className="font-display text-4xl font-extrabold">{text}</span>
                <span className="text-sm font-bold">Tap to change</span>
              </button>
              <p className="text-sm text-haze">
                {v === "stale"
                  ? "Over an hour old. Tap to confirm it is still right."
                  : `Updated ${fmtAgo(now - b.seats.updatedAt)}. Shows as not updated after an hour.`}
              </p>
              <button type="button" onClick={() => setSeat(b.id, "off")} className="self-start text-sm text-haze underline">
                Stop sharing {cat.seatNoun.toLowerCase()}
              </button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

function FlashCard({ b, now }: { b: Business; now: number }) {
  const { goFlash, endFlash } = useStore();
  const [text, setText] = useState("");
  const [mins, setMins] = useState(60);
  const cat = CATEGORY[b.category];
  const live = isFlashLive(b, now);
  return (
    <Card sizeKey="owner:flash" accent={cat.color} flashing={live} label="Flash offer">
      {() => (
        <div className="flex flex-1 flex-col gap-4">
          <CardTitle icon={LightningIcon} color={cat.color}>
            Flash offer
          </CardTitle>
          {live ? (
            <>
              <p className="font-display text-xl font-bold">{b.flash!.text}</p>
              <p className="text-4xl font-bold" style={{ color: cat.color }}>
                <Countdown ms={b.flash!.endsAt - now} />
              </p>
              <button type="button" onClick={() => endFlash(b.id)} className={`${btn} mt-auto bg-plum-2`}>
                End offer now
              </button>
            </>
          ) : (
            <form
              className="flex flex-1 flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                goFlash(b.id, text.trim(), mins);
                setText("");
              }}
            >
              <input
                className={field}
                value={text}
                maxLength={80}
                onChange={(e) => setText(e.target.value)}
                placeholder="Half-off lattes for the next hour"
                aria-label="Offer, one line"
              />
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="How long">
                {[15, 30, 60, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mins === m}
                    onClick={() => setMins(m)}
                    className={`rounded-lg border-2 border-line px-3 py-1 font-bold ${mins === m ? "bg-cream text-line" : "bg-ink"}`}
                  >
                    {m < 60 ? `${m} min` : `${m / 60} hr`}
                  </button>
                ))}
              </div>
              <button className={`${btn} mt-auto text-line`} style={{ background: cat.color }} disabled={!text.trim()}>
                <LightningIcon size={20} weight="fill" aria-hidden />
                Go live
              </button>
            </form>
          )}
        </div>
      )}
    </Card>
  );
}

function SpecialsCard({ b }: { b: Business }) {
  const { addSpecial, removeSpecial } = useStore();
  const cat = CATEGORY[b.category];
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(cat.specialLabel);
  const [deal, setDeal] = useState("");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [start, setStart] = useState("16:00");
  const [end, setEnd] = useState("18:00");
  return (
    <Card sizeKey="owner:specials" accent="#ffd23f" label={`${cat.specialLabel}s`}>
      {() => (
        <div className="flex flex-1 flex-col gap-4">
          <CardTitle icon={TagIcon} color="#ffd23f">
            {cat.specialLabel}s
          </CardTitle>
          {b.specials.length === 0 && <p className="text-haze">Add a deal that repeats every week.</p>}
          <ul className="flex flex-col gap-2">
            {b.specials.map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-2 rounded-xl bg-ink p-3">
                <span>
                  <span className="font-bold">{s.title}:</span> {s.deal}
                  <span className="block text-sm text-haze">
                    {fmtDays(s.days)}, {fmtTime(s.start)} to {fmtTime(s.end)}
                  </span>
                </span>
                <button type="button" onClick={() => removeSpecial(b.id, s.id)} aria-label={`Remove ${s.title}`} className="text-haze hover:text-tomato">
                  <TrashIcon size={20} weight="bold" />
                </button>
              </li>
            ))}
          </ul>
          {open ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!deal.trim() || !days.length) return;
                addSpecial(b.id, { title: title.trim() || cat.specialLabel, deal: deal.trim(), days, start, end });
                setDeal("");
                setOpen(false);
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Label text="Name">
                  <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} />
                </Label>
                <Label text="Deal">
                  <input className={field} value={deal} onChange={(e) => setDeal(e.target.value)} placeholder="$4 drafts" required />
                </Label>
              </div>
              <fieldset>
                <legend className="mb-1 text-sm font-bold text-haze">Days</legend>
                <div className="flex flex-wrap gap-1.5">
                  {DAY_NAMES.map((d, i) => {
                    const on = days.includes(i);
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])}
                        className={`rounded-lg border-2 border-line px-2.5 py-1 text-sm font-bold ${on ? "bg-sun text-line" : "bg-ink"}`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-3">
                <Label text="Starts">
                  <input className={field} type="time" value={start} onChange={(e) => setStart(e.target.value)} />
                </Label>
                <Label text="Ends">
                  <input className={field} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
                </Label>
              </div>
              <div className="flex gap-2">
                <button className={`${btn} bg-sun text-line`}>Add {cat.specialLabel.toLowerCase()}</button>
                <button type="button" className={`${btn} bg-plum-2`} onClick={() => setOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className={`${btn} mt-auto self-start bg-plum-2`}>
              <PlusIcon size={18} weight="bold" aria-hidden />
              Add {cat.specialLabel.toLowerCase()}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

function EventsCard({ b, now }: { b: Business; now: number }) {
  const { events, addEvent, removeEvent } = useStore();
  const mine = events.filter((e) => e.businessId === b.id && !isEventPast(e, now)).sort((a, z) => eventStart(a) - eventStart(z));
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", date: dateKey(now), start: "19:00", end: "21:00", host: "", price: "Free" });
  return (
    <Card sizeKey="owner:events" accent="#4cc9f0" label="Events">
      {() => (
        <div className="flex flex-1 flex-col gap-4">
          <CardTitle icon={CalendarStarIcon} color="#4cc9f0">
            Events
          </CardTitle>
          {mine.length === 0 && <p className="text-haze">List an event so locals know when to come by.</p>}
          <ul className="flex flex-col gap-2">
            {mine.map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-2 rounded-xl bg-ink p-3">
                <span>
                  <span className="font-bold">{e.title}</span>
                  <span className="block text-sm text-haze">
                    {fmtDay(e.date, now)}, {fmtTime(e.start)} to {fmtTime(e.end)}. Hosted by {e.host}. {e.price}.
                  </span>
                </span>
                <button type="button" onClick={() => removeEvent(e.id)} aria-label={`Remove ${e.title}`} className="text-haze hover:text-tomato">
                  <TrashIcon size={20} weight="bold" />
                </button>
              </li>
            ))}
          </ul>
          {open ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const host = form.host.trim() || b.name;
                addEvent({ ...form, title: form.title.trim(), host, hostIsVenue: host === b.name, businessId: b.id });
                setForm({ ...form, title: "", host: "" });
                setOpen(false);
              }}
            >
              <Label text="Title">
                <input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Trivia night" required />
              </Label>
              <div className="grid grid-cols-3 gap-3">
                <Label text="Date">
                  <input className={field} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
                </Label>
                <Label text="Starts">
                  <input className={field} type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required />
                </Label>
                <Label text="Ends">
                  <input className={field} type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} required />
                </Label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Label text="Host">
                  <input className={field} value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} placeholder={b.name} />
                </Label>
                <Label text="Price">
                  <input className={field} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </Label>
              </div>
              <div className="flex gap-2">
                <button className={`${btn} bg-sky text-line`}>Add event</button>
                <button type="button" className={`${btn} bg-plum-2`} onClick={() => setOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className={`${btn} mt-auto self-start bg-plum-2`}>
              <PlusIcon size={18} weight="bold" aria-hidden />
              Add event
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

function ProfileCard({ b }: { b: Business }) {
  const { updateBusiness } = useStore();
  const set = (patch: Partial<Business>) => updateBusiness(b.id, patch);
  return (
    <Card sizeKey="owner:profile" accent="#b9b3cc" label="Profile">
      {() => (
        <div className="flex flex-1 flex-col gap-3">
          <CardTitle icon={PencilSimpleIcon} color="#b9b3cc">
            Profile
          </CardTitle>
          <Label text="Name">
            <input className={field} value={b.name} onChange={(e) => set({ name: e.target.value })} />
          </Label>
          <Label text="Address">
            <input className={field} value={b.address} onChange={(e) => set({ address: e.target.value })} />
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Hours">
              <input className={field} value={b.hours} onChange={(e) => set({ hours: e.target.value })} />
            </Label>
            <Label text="Capacity">
              <input className={field} type="number" min={1} value={b.capacity} onChange={(e) => set({ capacity: Number(e.target.value) || 1 })} />
            </Label>
          </div>
          <Label text="One line about you">
            <input className={field} value={b.blurb} maxLength={100} onChange={(e) => set({ blurb: e.target.value })} />
          </Label>
          <fieldset>
            <legend className="mb-1 text-sm font-bold text-haze">Amenities</legend>
            <div className="flex flex-wrap gap-1.5">
              {AMENITY_TAGS.map((t) => {
                const on = b.tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ tags: on ? b.tags.filter((x) => x !== t) : [...b.tags, t] })}
                    className={`inline-flex items-center gap-1 rounded-lg border-2 border-line px-2.5 py-1 text-sm font-bold ${on ? "bg-cream text-line" : "bg-ink text-haze"}`}
                  >
                    <AmenityIcon tag={t} />
                    {t}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <p className="text-sm text-haze">Changes save as you type.</p>
        </div>
      )}
    </Card>
  );
}

function StoryCard({ b }: { b: Business }) {
  const { updateBusiness } = useStore();
  const [year, setYear] = useState("");
  const [text, setText] = useState("");
  return (
    <Card sizeKey="owner:story" accent="#ff5d8f" label="Story">
      {() => (
        <div className="flex flex-1 flex-col gap-3">
          <CardTitle icon={ScrollIcon} color="#ff5d8f">
            Your story
          </CardTitle>
          <Label text="Open since">
            <input
              className={field}
              type="number"
              min={1830}
              max={2100}
              value={b.since ?? ""}
              onChange={(e) => updateBusiness(b.id, { since: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="1987"
            />
          </Label>
          <Label text="How it started, in a few sentences">
            <textarea className={`${field} min-h-28`} value={b.story} onChange={(e) => updateBusiness(b.id, { story: e.target.value })} />
          </Label>
          <p className="text-sm font-bold text-haze">Milestones</p>
          <ul className="flex flex-col gap-1.5">
            {b.milestones.map((m, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-lg bg-ink px-3 py-2">
                <span>
                  <span className="font-bold text-bubble">{m.year}</span> {m.text}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${m.year} milestone`}
                  className="text-haze hover:text-tomato"
                  onClick={() => updateBusiness(b.id, { milestones: b.milestones.filter((_, j) => j !== i) })}
                >
                  <TrashIcon size={18} weight="bold" />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const y = Number(year);
              if (!y || !text.trim()) return;
              const milestones = [...b.milestones, { year: y, text: text.trim() }].sort((a, z) => a.year - z.year);
              updateBusiness(b.id, { milestones });
              setYear("");
              setText("");
            }}
          >
            <input className={`${field} w-24`} type="number" value={year} onChange={(e) => setYear(e.target.value)} placeholder="Year" aria-label="Milestone year" />
            <input className={field} value={text} onChange={(e) => setText(e.target.value)} placeholder="What happened" aria-label="Milestone" />
            <button className={`${btn} bg-bubble px-3 text-line`} aria-label="Add milestone">
              <PlusIcon size={18} weight="bold" />
            </button>
          </form>
        </div>
      )}
    </Card>
  );
}

function PartnersCard({ b }: { b: Business }) {
  const [leads, setLeads] = useState<PartnerLead[] | null>(null);
  const [linked, setLinked] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await callTavily<PartnerLead[]>({ mode: "research", neighborhood: b.neighborhood, category: b.category });
      setLeads(r.data);
      setLinked(r.linked);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card sizeKey="owner:partners" defaultSize="m" accent="#3ddc97" label="Partners nearby">
      {() => (
        <div className="flex flex-1 flex-col gap-4">
          <CardTitle icon={HandshakeIcon} color="#3ddc97">
            Partners nearby
          </CardTitle>
          <p className="text-haze">Find events, organizers, and community groups in {b.neighborhood} to team up with.</p>
          {error && <p className="font-bold text-tomato">{error}</p>}
          {leads && (
            <>
              {!linked && <p className="text-sm text-haze">Sample results. Live web research turns on when Tavily is linked.</p>}
              <ul className="grid gap-2 sm:grid-cols-2">
                {leads.map((l) => (
                  <li key={l.name} className="rounded-xl bg-ink p-3">
                    <span className="text-sm font-bold text-mint">{l.kind}</span>
                    <span className="block font-bold">{l.name}</span>
                    <span className="block text-sm text-haze">{l.detail}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" onClick={run} disabled={busy} className={`${btn} mt-auto self-start bg-mint text-line`}>
            <MagnifyingGlassIcon size={18} weight="bold" aria-hidden />
            {busy ? "Searching" : leads ? "Search again" : "Find partners"}
          </button>
        </div>
      )}
    </Card>
  );
}

export function OwnerView({ now }: { now: number }) {
  const { businesses, events, ownerId, signOut } = useStore();
  const b = businesses.find((x) => x.id === ownerId);
  if (!b) return <Onboarding />;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-haze">Your dashboard</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight">{b.name}</h1>
        </div>
        <button type="button" onClick={signOut} className={`${btn} bg-plum-2`}>
          <SignOutIcon size={18} weight="bold" aria-hidden />
          Switch business
        </button>
      </div>
      <CardGrid>
        <SeatCard b={b} now={now} />
        <FlashCard b={b} now={now} />
        <BusinessCard b={b} events={events} now={now} sizeKey="owner:preview" />
        <SpecialsCard b={b} />
        <EventsCard b={b} now={now} />
        <PartnersCard b={b} />
        <ProfileCard b={b} />
        <StoryCard b={b} />
      </CardGrid>
    </>
  );
}
