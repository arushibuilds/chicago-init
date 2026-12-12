import Link from "next/link";
import { Card, Empty, Header, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { readWebFeed, readWebProfile } from "@/lib/web";
import { refreshFeedAction } from "./actions";
import { SubmitButton } from "./submit-button";
import { ProfileForm, Provenance, WebFeedList, WebProfileCard } from "./web-views";

// Live refresh = 3 Tavily searches in parallel + 1 Claude call. Ask the platform for headroom; lib/web caps each call.
export const maxDuration = 26;

export default async function Discover({ searchParams }: { searchParams: Promise<{ n?: string; p?: string; err?: string }> }) {
  const user = await requireUser();
  const db = await readDb();
  const { n, p, err } = await searchParams;
  const hood = db.neighborhoods.find((x) => x.id === n) ?? db.neighborhoods.find((x) => x.id === user.homeNeighborhood) ?? db.neighborhoods[0];
  const feed = await readWebFeed(hood.id);
  const profile = p ? await readWebProfile(p) : null;

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-500">Live from the web, cleaned up by Claude</p>
            <h1 className="text-3xl font-bold">What&apos;s on in {hood.name}</h1>
          </div>
          <nav aria-label="Neighborhood" className="flex flex-wrap gap-2">
            {db.neighborhoods.map((x) => (
              <Link
                key={x.id}
                href={`/discover?n=${x.id}`}
                className={`rounded-full border px-3 py-1 text-sm ${x.id === hood.id ? "border-chi-navy bg-chi-navy text-white" : "border-zinc-300 bg-white hover:border-chi-sky"}`}
              >
                {x.name}
              </Link>
            ))}
          </nav>
        </div>

        {err && (
          <p role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Live refresh didn&apos;t finish ({err}). Showing the most recent saved results instead.
          </p>
        )}

        <Section title="Look up any local spot" id="profile">
          <Card className="space-y-3">
            <p className="text-sm text-zinc-600">
              Every business gets a profile before it signs up: Tavily searches the web, Claude writes it up with sources.
            </p>
            <ProfileForm hoodId={hood.id} defaultName={p ?? ""} />
          </Card>
          {profile?.data && (
            <div className="space-y-1">
              <Provenance source={profile.source} fetchedAt={profile.data.fetchedAt} timings={profile.data.timings} model={profile.data.model} />
              <WebProfileCard profile={profile.data} />
            </div>
          )}
          {p && !profile?.data && <Empty>No profile for “{p}” yet. Press Build profile to search the web.</Empty>}
        </Section>

        <Section title={`Happening in ${hood.name}`} count={feed.data?.items.length} id="web-feed">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {feed.data ? (
              <Provenance source={feed.source} fetchedAt={feed.data.fetchedAt} timings={feed.data.timings} model={feed.data.model} />
            ) : (
              <p className="text-xs text-zinc-500">Not fetched yet.</p>
            )}
            <form action={refreshFeedAction}>
              <input type="hidden" name="n" value={hood.id} />
              <SubmitButton pendingText="Searching the web…">Refresh from the web</SubmitButton>
            </form>
          </div>
          {feed.data && <WebFeedList feed={feed.data} />}
        </Section>
      </main>
    </>
  );
}
