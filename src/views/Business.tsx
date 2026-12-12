import { useState } from "react";
import { buildProfileFromWeb, type EntityProfile } from "../entity";
import { seatStatus, setState, uid } from "../store";
import { dayNames, formatTime, minutesAgo, timeLeft } from "../time";
import { NEIGHBORHOODS, type Business, type Neighborhood, type State } from "../types";
import { btnCls, Card, Empty, inputCls, navyCls, primaryCls, SeatBadge, SectionTitle, SourceLink, Tag } from "../ui";

const DURATIONS = [
  { label: "1 minute (test)", min: 1 },
  { label: "1 hour", min: 60 },
  { label: "Today (6 hours)", min: 360 },
  { label: "1 day", min: 1440 },
  { label: "1 week", min: 10080 },
];

const patchBiz = (id: string, patch: (b: Business) => Partial<Business>) =>
  setState((s) => ({ ...s, businesses: s.businesses.map((b) => (b.id === id ? { ...b, ...patch(b) } : b)) }));

/** Tavily entity: draft a business profile from the web. */
function WebProfile({ name, neighborhood, onUse }: { name: string; neighborhood: string; onUse: (p: EntityProfile) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [draft, setDraft] = useState<EntityProfile | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={navyCls}
        disabled={busy || !name}
        onClick={async () => {
          setBusy(true);
          setErr("");
          try {
            setDraft(await buildProfileFromWeb(name, neighborhood));
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Searching the web..." : "Build my profile from the web (Tavily)"}
      </button>
      {err && <p className="text-sm text-red-700">{err}</p>}
      {draft && (
        <Card className="border-chi-sky bg-sky-50">
          <p className="text-xs font-semibold uppercase text-sky-800">Draft from the web</p>
          <p className="mt-1 text-sm">{draft.summary}</p>
          {draft.address && <p className="text-xs text-zinc-600">Address: {draft.address}</p>}
          <div className="mt-1 flex flex-wrap gap-3">{draft.sources.slice(0, 3).map((s) => <SourceLink key={s.url} url={s.url} label={s.title.slice(0, 40)} />)}</div>
          <button type="button" className={`${btnCls} mt-2`} onClick={() => onUse(draft)}>Use this draft</button>
        </Card>
      )}
    </div>
  );
}

function ClaimFlow({ state }: { state: State }) {
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", neighborhood: "Logan Square" as Neighborhood, address: "", category: "cafe", description: "", website: "" });
  const unclaimed = state.businesses.filter((b) => !b.claimedBy && b.name.toLowerCase().includes(q.toLowerCase()));
  const claim = (id: string) => patchBiz(id, () => ({ claimedBy: "owner" }));
  return (
    <div className="space-y-4">
      <Card>
        <p className="font-semibold">Claim your business profile</p>
        <p className="text-sm text-zinc-600">We built profiles for local businesses from the web. Find yours and claim it to post deals, happy hours and live seats.</p>
        <input aria-label="Search businesses" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} className={inputCls} />
        <ul className="mt-3 max-h-80 divide-y overflow-auto" data-testid="claim-list">
          {unclaimed.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2">
              <div>
                <p className="text-sm font-medium">{b.name}</p>
                <p className="text-xs text-zinc-500">{b.neighborhood}{b.address ? ` · ${b.address}` : ""}</p>
              </div>
              <button className={btnCls} onClick={() => claim(b.id)} aria-label={`Claim ${b.name}`}>Claim</button>
            </li>
          ))}
          {unclaimed.length === 0 && <li className="py-2 text-sm text-zinc-500">No match.</li>}
        </ul>
        <button className="mt-3 text-sm underline decoration-chi-sky" onClick={() => setAdding(!adding)}>Not listed? Add your business</button>
      </Card>
      {adding && (
        <Card>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const id = uid("b");
              setState((s) => ({
                ...s,
                businesses: [...s.businesses, {
                  id, name: form.name, neighborhood: form.neighborhood, address: form.address, category: form.category, description: form.description,
                  website: form.website || undefined, source: "app", amenities: { wifi: false, outlets: false, quiet: false }, claimedBy: "owner",
                  maxOccupancy: null, openSeats: null, seatsUpdatedAt: null, happyHours: [], venue: null,
                }],
              }));
            }}
          >
            <label className="text-sm font-medium">Business name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></label>
            <label className="text-sm font-medium">Neighborhood
              <select value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value as Neighborhood })} className={inputCls}>
                {NEIGHBORHOODS.map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <div className="sm:col-span-2">
              <WebProfile name={form.name} neighborhood={form.neighborhood} onUse={(p) => setForm({ ...form, description: p.summary, address: p.address || form.address, website: p.website || form.website })} />
            </div>
            <label className="text-sm font-medium">Address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} /></label>
            <label className="text-sm font-medium">Category<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls} /></label>
            <label className="text-sm font-medium sm:col-span-2">Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} /></label>
            <button className={`${primaryCls} sm:col-span-2 sm:justify-self-start`}>Add and claim</button>
          </form>
        </Card>
      )}
    </div>
  );
}

function FootTraffic({ b, state, now }: { b: Business; state: State; now: Date }) {
  const [max, setMax] = useState(b.maxOccupancy ?? 30);
  const deals = state.deals.filter((d) => d.businessId === b.id && new Date(d.endsAt) > now);
  const status = seatStatus(b, now);
  const setSeats = (open: number, maxOcc = b.maxOccupancy ?? max) =>
    patchBiz(b.id, () => ({ maxOccupancy: maxOcc, openSeats: Math.max(0, Math.min(maxOcc, open)), seatsUpdatedAt: new Date().toISOString() }));
  const checklist = [
    { done: !!b.description, label: "Profile description" },
    { done: deals.length > 0, label: "An active deal" },
    { done: b.happyHours.length > 0, label: "Happy hour listed" },
    { done: status.tone !== "gray", label: "Live seats shared in the last 2 hours" },
    { done: b.amenities.wifi || b.amenities.outlets || b.amenities.quiet, label: "Amenities for third-space seekers" },
  ];
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-zinc-500">Your business</p>
            <h2 className="text-2xl font-bold" data-testid="my-business">{b.name}</h2>
            <p className="text-sm text-zinc-600">{b.neighborhood}{b.address ? ` · ${b.address}` : ""}</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold">Foot traffic checklist</p>
            <ul>{checklist.map((c) => <li key={c.label} className={c.done ? "text-emerald-700" : "text-zinc-500"}>{c.done ? "✓" : "○"} {c.label}</li>)}</ul>
          </div>
        </div>
        <div className="mt-3"><WebProfile name={b.name} neighborhood={b.neighborhood} onUse={(p) => patchBiz(b.id, () => ({ description: p.summary, address: p.address || b.address, website: p.website || b.website, source: "tavily-entity" }))} /></div>
        <a href="/programs/" className="mt-3 block rounded-lg border border-chi-sky bg-sky-50 p-3 text-sm hover:bg-sky-100" data-testid="programs-link">
          <span className="font-semibold text-chi-navy">Programs you may qualify for →</span>{" "}
          <span className="text-zinc-600">City grants and support for {b.name}, matched to your business.</span>
        </a>
      </Card>

      <section>
        <SectionTitle>Live seats</SectionTitle>
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-4xl font-bold tabular-nums" data-testid="open-seats">{b.openSeats ?? "–"}<span className="text-lg font-normal text-zinc-500"> / {b.maxOccupancy ?? "?"} open</span></p>
            <div className="text-right">
              <SeatBadge status={status} open={b.openSeats} max={b.maxOccupancy} />
              <p className="text-xs text-zinc-500">{b.seatsUpdatedAt ? `Updated ${minutesAgo(b.seatsUpdatedAt, now)} min ago` : "Not shared yet"} · hides after 2h without an update</p>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm font-medium">Max occupancy<input type="number" min={1} value={max} onChange={(e) => setMax(Number(e.target.value) || 1)} className={`${inputCls} w-28`} /></label>
            <button className={btnCls} onClick={() => setSeats(b.openSeats ?? max, max)}>Save max</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[-5, -1, 1, 5].map((d) => <button key={d} className={btnCls} aria-label={`Seats ${d > 0 ? "+" : ""}${d}`} onClick={() => setSeats((b.openSeats ?? b.maxOccupancy ?? max) + d)}>{d > 0 ? `+${d}` : d}</button>)}
            <button className={btnCls} onClick={() => setSeats(0)}>We're full</button>
            <button className={btnCls} onClick={() => setSeats(b.maxOccupancy ?? max)}>All seats open</button>
          </div>
        </Card>
      </section>

      <section>
        <SectionTitle count={deals.length}>Promotions</SectionTitle>
        <Card>
          <form
            className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const minutes = Number(fd.get("duration"));
              setState((s) => ({
                ...s,
                deals: [{ id: uid("d"), businessId: b.id, title: String(fd.get("title")), details: String(fd.get("details") ?? ""), endsAt: new Date(Date.now() + minutes * 60000).toISOString(), createdAt: new Date().toISOString(), source: "app" }, ...s.deals],
              }));
              e.currentTarget.reset();
            }}
          >
            <label className="text-sm font-medium">Deal<input name="title" required maxLength={80} placeholder="2-for-1 pastries" className={inputCls} /></label>
            <label className="text-sm font-medium">Details<input name="details" maxLength={200} placeholder="Optional" className={inputCls} /></label>
            <label className="text-sm font-medium">Runs for
              <select name="duration" defaultValue={1440} className={inputCls}>{DURATIONS.map((d) => <option key={d.min} value={d.min}>{d.label}</option>)}</select>
            </label>
            <button className={primaryCls}>Post deal</button>
          </form>
          <p className="mt-2 text-xs text-zinc-500">Deals disappear from Chi-init the moment they expire.</p>
        </Card>
        <ul className="mt-3 space-y-2">
          {deals.map((d) => (
            <li key={d.id}>
              <Card className="flex items-center justify-between gap-3">
                <div><p className="font-medium">{d.title}</p><p className="text-xs text-zinc-500">{timeLeft(d.endsAt, now)}</p></div>
                <button className="text-sm text-red-700 hover:underline" onClick={() => setState((s) => ({ ...s, deals: s.deals.filter((x) => x.id !== d.id) }))}>End now</button>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionTitle count={b.happyHours.length}>Happy hours</SectionTitle>
        <ul className="mb-3 space-y-2">{b.happyHours.map((h, i) => <li key={i}><Card><p className="font-medium">{h.deal}</p><p className="text-sm text-zinc-500">{dayNames(h.days)}, {formatTime(h.start)} to {formatTime(h.end)}</p></Card></li>)}</ul>
        <Card>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const days = fd.getAll("days").map(Number);
              const start = String(fd.get("start")), end = String(fd.get("end"));
              if (!days.length || start >= end) return;
              patchBiz(b.id, (x) => ({ happyHours: [...x.happyHours, { days, start, end, deal: String(fd.get("deal")) }] }));
              e.currentTarget.reset();
            }}
          >
            <fieldset className="flex flex-wrap gap-3 text-sm"><legend className="mb-1 font-medium">Days</legend>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => <label key={d} className="flex items-center gap-1"><input type="checkbox" name="days" value={i} /> {d}</label>)}
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-[auto_auto_1fr_auto] sm:items-end">
              <label className="text-sm font-medium">From<input name="start" type="time" required className={inputCls} /></label>
              <label className="text-sm font-medium">To<input name="end" type="time" required className={inputCls} /></label>
              <label className="text-sm font-medium">Deal<input name="deal" required maxLength={100} className={inputCls} /></label>
              <button className={btnCls}>Add happy hour</button>
            </div>
          </form>
        </Card>
      </section>

      <section>
        <SectionTitle>Amenities for third-space seekers</SectionTitle>
        <Card className="flex flex-wrap gap-4 text-sm">
          {(["wifi", "outlets", "quiet"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2 capitalize">
              <input type="checkbox" checked={b.amenities[k]} onChange={() => patchBiz(b.id, (x) => ({ amenities: { ...x.amenities, [k]: !x.amenities[k] } }))} /> {k}
            </label>
          ))}
        </Card>
      </section>
    </div>
  );
}

export function BusinessView({ state, now }: { state: State; now: Date }) {
  const mine = state.businesses.filter((b) => b.claimedBy === "owner");
  return (
    <div className="space-y-8">
      {mine.length === 0 ? <ClaimFlow state={state} /> : (
        <>
          {mine.map((b) => <FootTraffic key={b.id} b={b} state={state} now={now} />)}
          <details className="text-sm"><summary className="cursor-pointer text-zinc-600">Claim another business</summary><div className="mt-3"><ClaimFlow state={state} /></div></details>
        </>
      )}
      {mine.length === 0 && <Empty>Claimed businesses show up here with tools to increase foot traffic.</Empty>}
      <p className="text-xs text-zinc-400"><Tag>Demo</Tag> Claims are not verified yet.</p>
    </div>
  );
}
