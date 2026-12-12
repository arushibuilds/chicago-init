import Link from "next/link";
import { Card, Empty, Header, Miles, SeatBadge, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { buildFeed } from "@/lib/feed";
import { formatTime, formatWhen, minutesAgo } from "@/lib/time";

export default async function AroundMe({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const user = await requireUser();
  const db = await readDb();
  const { n } = await searchParams;
  const hood = n === "all" || db.neighborhoods.some((x) => x.id === n) ? n! : user.homeNeighborhood;
  const feed = buildFeed(db, hood);
  const hoodName = feed.center?.name ?? "All of Chicago";

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-zinc-500">Hi {user.name.split(" ")[0]}, here is what is going on around</p>
            <h1 className="text-3xl font-bold">{hoodName}</h1>
          </div>
          <nav aria-label="Neighborhood" className="flex flex-wrap gap-2">
            {[...db.neighborhoods, { id: "all", name: "All" }].map((x) => (
              <Link
                key={x.id}
                href={`/?n=${x.id}`}
                className={`rounded-full border px-3 py-1 text-sm ${x.id === hood ? "border-chi-navy bg-chi-navy text-white" : "border-zinc-300 bg-white hover:border-chi-sky"}`}
              >
                {x.name}
              </Link>
            ))}
          </nav>
        </div>

        <Link
          href={`/discover?n=${hood === "all" ? user.homeNeighborhood : hood}`}
          className="block rounded-lg border border-chi-sky bg-sky-50 p-4 hover:bg-sky-100"
          data-testid="discover-link"
        >
          <span className="font-semibold text-chi-navy">Live from the web →</span>{" "}
          <span className="text-sm text-zinc-600">Real events, pop-ups and happy hours in {hoodName}, found by Tavily and checked by Claude.</span>
        </Link>

        <div className="grid gap-8 lg:grid-cols-2">
          <Section title="Events" count={feed.events.length} id="events">
            {feed.events.length === 0 ? (
              <Empty>No events in the next two weeks here yet.</Empty>
            ) : (
              <ul className="space-y-3" data-testid="events">
                {feed.events.map((e) => (
                  <li key={e.id}>
                    <Card>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-chi-red">{e.category}</p>
                          <p className="font-semibold">{e.title}</p>
                          <p className="text-sm text-zinc-600">
                            {formatWhen(e.startsAt)} at{" "}
                            <Link href={`/business/${e.business.id}`} className="underline decoration-chi-sky">
                              {e.business.name}
                            </Link>
                          </p>
                          <p className="text-xs text-zinc-500">Hosted by {e.hostName}</p>
                        </div>
                        <Miles miles={e.miles} />
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <div className="space-y-8">
            <Section title="Happy hour right now" count={feed.happyHoursNow.length} id="happy-hours">
              {feed.happyHoursNow.length === 0 ? (
                <Empty>No happy hours running right now. Check back this afternoon.</Empty>
              ) : (
                <ul className="space-y-3" data-testid="happy-hours">
                  {feed.happyHoursNow.map(({ business, happyHour, miles }) => (
                    <li key={business.id}>
                      <Card className="border-l-4 border-l-chi-sky">
                        <div className="flex justify-between gap-3">
                          <Link href={`/business/${business.id}`} className="font-semibold hover:underline">{business.name}</Link>
                          <Miles miles={miles} />
                        </div>
                        <p className="text-sm">{happyHour.deal}</p>
                        <p className="text-xs text-zinc-500">Until {formatTime(happyHour.end)}</p>
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Deals" count={feed.deals.length} id="deals">
              {feed.deals.length === 0 ? (
                <Empty>No deals nearby right now.</Empty>
              ) : (
                <ul className="space-y-3" data-testid="deals">
                  {feed.deals.map((d) => (
                    <li key={d.id}>
                      <Card>
                        <div className="flex justify-between gap-3">
                          <p className="font-semibold">{d.title}</p>
                          <Miles miles={d.miles} />
                        </div>
                        <p className="text-sm text-zinc-600">{d.details}</p>
                        <p className="mt-1 text-xs text-zinc-500">
                          <Link href={`/business/${d.business.id}`} className="underline decoration-chi-sky">{d.business.name}</Link>
                          {" · "}ends {formatWhen(d.endsAt)}
                        </p>
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>

        <Section title="Seats near you" id="seats">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="seats">
            {feed.spots.map(({ business: b, status, miles }) => (
              <li key={b.id}>
                <Card>
                  <div className="flex justify-between gap-3">
                    <Link href={`/business/${b.id}`} className="font-semibold hover:underline">{b.name}</Link>
                    <Miles miles={miles} />
                  </div>
                  <p className="text-xs capitalize text-zinc-500">{b.category}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <SeatBadge status={status} open={b.openSeats} max={b.maxOccupancy} />
                    {b.seatsUpdatedAt && status.tone !== "gray" && (
                      <span className="text-xs text-zinc-400">{minutesAgo(b.seatsUpdatedAt)} min ago</span>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </Section>
      </main>
    </>
  );
}
