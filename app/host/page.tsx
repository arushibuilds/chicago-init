import Link from "next/link";
import { createEvent } from "@/app/actions";
import { Card, Empty, Header, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/time";

const input = "mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm";

export default async function HostPage({ searchParams }: { searchParams: Promise<{ created?: string; error?: string }> }) {
  const user = await requireUser(["host", "owner"]);
  const { created, error } = await searchParams;
  const db = await readDb();
  const venues = db.businesses.filter((b) =>
    b.venue && (user.role === "host" || user.businessIds.includes(b.id)),
  );
  const hoods = new Map(db.neighborhoods.map((n) => [n.id, n.name]));
  const mine = db.events.filter((e) => e.hostId === user.id).sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-6">
        <h1 className="text-3xl font-bold">Host an event</h1>
        {created && <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">Event published. Locals nearby can see it now.</p>}
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">Please fill in the title, venue, date and time.</p>}

        <Section title="Venues open to hosts">
          <ul className="grid gap-3 sm:grid-cols-2">
            {venues.map((b) => (
              <li key={b.id}>
                <Card>
                  <Link href={`/business/${b.id}`} className="font-semibold hover:underline">{b.name}</Link>
                  <p className="text-xs text-zinc-500">{hoods.get(b.neighborhood)} · {b.address}</p>
                  <p className="mt-1 text-sm">{b.venue!.spaceType} · up to {b.venue!.capacity}</p>
                  <p className="text-xs text-zinc-500">{b.venue!.amenities.join(", ")}</p>
                </Card>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Publish an event">
          <Card>
            <form action={createEvent} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">
                Event title
                <input name="title" required maxLength={100} className={input} />
              </label>
              <label className="text-sm font-medium">
                Venue
                <select name="businessId" required className={input}>
                  {venues.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">
                Category
                <select name="category" className={input}>
                  {["Community", "Music", "Networking", "Workshop", "Market", "Food", "Fitness"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Date<input name="date" type="date" required className={input} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium">Start<input name="time" type="time" required className={input} /></label>
                <label className="text-sm font-medium">Hours<input name="hours" type="number" min={1} max={12} defaultValue={2} className={input} /></label>
              </div>
              <label className="text-sm font-medium sm:col-span-2">
                Details
                <textarea name="description" rows={3} maxLength={500} className={input} />
              </label>
              <button className="rounded bg-chi-red px-4 py-2 font-semibold text-white sm:col-span-2 sm:justify-self-start">Publish event</button>
            </form>
          </Card>
        </Section>

        <Section title="Your events" count={mine.length}>
          {mine.length === 0 ? (
            <Empty>You have not published any events yet.</Empty>
          ) : (
            <ul className="space-y-2">
              {mine.map((e) => (
                <li key={e.id}>
                  <Card>
                    <p className="font-medium">{e.title}</p>
                    <p className="text-sm text-zinc-500">
                      {formatWhen(e.startsAt)} at {db.businesses.find((b) => b.id === e.businessId)?.name}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </main>
    </>
  );
}
