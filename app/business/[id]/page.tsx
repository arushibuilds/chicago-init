import Link from "next/link";
import { notFound } from "next/navigation";
import { claimBusiness } from "@/app/actions";
import { Card, Empty, Header, SeatBadge, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { activeHappyHour, seatStatus } from "@/lib/feed";
import { dayNames, formatTime, formatWhen, minutesAgo } from "@/lib/time";

export default async function BusinessPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const db = await readDb();
  const b = db.businesses.find((x) => x.id === id);
  if (!b) notFound();

  const now = new Date();
  const status = seatStatus(b, now);
  const hhNow = activeHappyHour(b, now);
  const deals = db.deals.filter((d) => d.businessId === b.id && new Date(d.endsAt) > now);
  const events = db.events.filter((e) => e.businessId === b.id && new Date(e.endsAt) > now).sort((a, c) => a.startsAt.localeCompare(c.startsAt));
  const hood = db.neighborhoods.find((n) => n.id === b.neighborhood);

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
        <Link href="/" className="text-sm text-zinc-500 hover:underline">← Around me</Link>
        <div>
          <p className="text-sm capitalize text-zinc-500">{b.category} · {hood?.name}</p>
          <h1 className="text-3xl font-bold">{b.name}</h1>
          <p className="text-zinc-600">{b.address}, Chicago</p>
          <p className="mt-2">{b.description}</p>
        </div>

        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Live seats</p>
            <p className="text-xs text-zinc-500">
              {b.seatsUpdatedAt ? `Updated by the business ${minutesAgo(b.seatsUpdatedAt)} min ago` : "Not updated yet"}
            </p>
          </div>
          <SeatBadge status={status} open={b.openSeats} max={b.maxOccupancy} />
        </Card>

        {!b.claimedBy && (
          <Card className="border-chi-sky bg-sky-50">
            <p className="font-semibold">Is this your business?</p>
            <p className="text-sm text-zinc-600">Claim it to post live seats, happy hours and deals.</p>
            {user.role === "owner" ? (
              <form action={claimBusiness} className="mt-3">
                <input type="hidden" name="businessId" value={b.id} />
                <button className="rounded bg-chi-navy px-4 py-2 text-sm font-semibold text-white">Claim this business</button>
              </form>
            ) : (
              <p className="mt-2 text-xs text-zinc-500">Log in with a business owner account to claim.</p>
            )}
          </Card>
        )}

        <Section title="Happy hours">
          {b.happyHours.length === 0 ? (
            <Empty>No happy hours listed.</Empty>
          ) : (
            <ul className="space-y-2">
              {b.happyHours.map((h, i) => (
                <li key={i}>
                  <Card className={h === hhNow ? "border-l-4 border-l-chi-sky" : ""}>
                    <p className="font-medium">{h.deal}</p>
                    <p className="text-sm text-zinc-500">
                      {dayNames(h.days)}, {formatTime(h.start)} to {formatTime(h.end)}
                      {h === hhNow && <span className="ml-2 font-semibold text-chi-sky">On now</span>}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Deals">
          {deals.length === 0 ? (
            <Empty>No active deals.</Empty>
          ) : (
            <ul className="space-y-2">
              {deals.map((d) => (
                <li key={d.id}>
                  <Card>
                    <p className="font-medium">{d.title}</p>
                    <p className="text-sm text-zinc-600">{d.details}</p>
                    <p className="text-xs text-zinc-500">Ends {formatWhen(d.endsAt)}</p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Upcoming events">
          {events.length === 0 ? (
            <Empty>No upcoming events.</Empty>
          ) : (
            <ul className="space-y-2">
              {events.map((e) => (
                <li key={e.id}>
                  <Card>
                    <p className="font-medium">{e.title}</p>
                    <p className="text-sm text-zinc-600">{formatWhen(e.startsAt)} · hosted by {e.hostName}</p>
                    {e.description && <p className="text-sm">{e.description}</p>}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {b.venue && (
          <Section title="Host your event here">
            <Card>
              <p className="font-medium">{b.venue.spaceType} · up to {b.venue.capacity} people</p>
              <p className="text-sm text-zinc-600">{b.venue.amenities.join(", ")}</p>
            </Card>
          </Section>
        )}
      </main>
    </>
  );
}
