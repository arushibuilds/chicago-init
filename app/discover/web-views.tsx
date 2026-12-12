import { Card, Empty } from "@/components/ui";
import type { WebFeed, WebItem, WebProfile } from "@/lib/web";
import { buildProfileAction } from "./actions";
import { SubmitButton } from "./submit-button";

const KIND_LABEL: Record<WebItem["kind"], string> = { event: "Event", deal: "Deal", happy_hour: "Happy hour" };

export function SourceLink({ url }: { url: string }) {
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {}
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-xs text-zinc-500 underline decoration-chi-sky">
      source: {host}
    </a>
  );
}

export function Provenance({ source, fetchedAt, timings, model }: { source: string; fetchedAt: string; timings?: { totalMs: number }; model?: string }) {
  const when = new Date(fetchedAt).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const label =
    source === "live"
      ? `Live from the web just now${timings ? ` · ${(timings.totalMs / 1000).toFixed(1)}s` : ""}`
      : source === "cache"
        ? `From the web · fetched ${when}`
        : `Saved snapshot from ${when}`;
  return (
    <p className="text-xs text-zinc-500">
      {label} · Tavily search{model && model !== "snapshot" ? ` + ${model}` : ""}
    </p>
  );
}

export function WebFeedList({ feed }: { feed: WebFeed }) {
  if (feed.items.length === 0) return <Empty>Nothing current found on the web for {feed.neighborhood}. Try Refresh.</Empty>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid="web-feed">
      {feed.items.map((i, idx) => (
        <li key={idx}>
          <Card className={i.kind === "happy_hour" ? "border-l-4 border-l-chi-sky" : i.kind === "deal" ? "border-l-4 border-l-chi-red" : ""}>
            <p className="text-xs font-semibold uppercase tracking-wide text-chi-red">{KIND_LABEL[i.kind]} · from the web</p>
            <p className="font-semibold">{i.title}</p>
            <p className="text-sm text-zinc-600">
              {i.when} · {i.place}
              {i.address ? `, ${i.address}` : ""}
            </p>
            {i.details && <p className="text-sm">{i.details}</p>}
            <div className="mt-1 flex items-center justify-between gap-2">
              <SourceLink url={i.sourceUrl} />
              <form action={buildProfileAction}>
                <input type="hidden" name="name" value={i.place} />
                <input type="hidden" name="n" value={hoodIdFromName(feed.neighborhood)} />
                <button className="text-xs font-medium text-chi-navy underline">Profile</button>
              </form>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

const hoodIdFromName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function WebProfileCard({ profile }: { profile: WebProfile }) {
  if (!profile.found) {
    return <Empty>Couldn&apos;t build a reliable profile for “{profile.query}”. {profile.notFoundReason}</Empty>;
  }
  return (
    <Card className="space-y-3" >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-chi-red">Profile built from the web</p>
        <h3 className="text-xl font-bold">{profile.name}</h3>
        {profile.address && <p className="text-sm text-zinc-600">{profile.address}</p>}
        {profile.hours && <p className="text-sm text-zinc-600">Hours: {profile.hours}</p>}
      </div>
      {profile.summary && <p>{profile.summary}</p>}
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-zinc-100 px-2 py-0.5">
          Laptop-friendly: {profile.laptopFriendly === "unknown" ? "not sure" : profile.laptopFriendly}
        </span>
        {profile.goodFor.map((g) => (
          <span key={g} className="rounded-full bg-sky-50 px-2 py-0.5 text-chi-navy">{g}</span>
        ))}
      </div>
      {profile.happyHour && <p className="text-sm"><span className="font-semibold">Happy hour:</span> {profile.happyHour}</p>}
      {profile.upcoming.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Coming up</p>
          <ul className="text-sm">
            {profile.upcoming.map((u, i) => (
              <li key={i}>{u.when}: {u.title} <SourceLink url={u.sourceUrl} /></li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <p className="text-sm font-semibold">What the web says</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {profile.facts.map((f, i) => (
            <li key={i}>{f.fact} <SourceLink url={f.sourceUrl} /></li>
          ))}
        </ul>
      </div>
      <p className="rounded bg-sky-50 p-2 text-xs text-chi-navy">
        Is this your business? Claim it on Chi-init to keep these details accurate and post live seats and deals.
      </p>
    </Card>
  );
}

export function ProfileForm({ hoodId, defaultName = "", label = "Build profile" }: { hoodId: string; defaultName?: string; label?: string }) {
  return (
    <form action={buildProfileAction} className="flex flex-wrap gap-2">
      <input type="hidden" name="n" value={hoodId} />
      <input
          name="name"
          required
          defaultValue={defaultName}
          placeholder="Any local spot, e.g. Gaslight Coffee Roasters"
          className="min-w-64 flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
        />
      <SubmitButton pendingText="Searching the web…">{label}</SubmitButton>
    </form>
  );
}
