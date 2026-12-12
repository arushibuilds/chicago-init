import Link from "next/link";
import { addHappyHour, endDeal, postDeal, updateSeats } from "@/app/actions";
import { Card, Empty, Header, SeatBadge, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { seatStatus } from "@/lib/feed";
import { dayNames, formatTime, formatWhen, minutesAgo } from "@/lib/time";

const input = "mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm";
const btn = "rounded border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold hover:border-chi-sky";

export default async function PortalPage() {
  const user = await requireUser(["owner"]);
  const db = await readDb();
  const mine = db.businesses.filter((b) => user.businessIds.includes(b.id));
  const unclaimed = db.businesses.filter((b) => !b.claimedBy);

  return (
    <>
      <Header user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-6">
        <h1 className="text-3xl font-bold">Partner portal</h1>

        {mine.length === 0 && <Empty>You have not claimed a business yet.</Empty>}

        {mine.map((b) => {
          const status = seatStatus(b);
          const deals = db.deals.filter((d) => d.businessId === b.id && new Date(d.endsAt) > new Date());
          return (
            <div key={b.id} className="space-y-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-2xl font-semibold">{b.name}</h2>
                <Link href={`/business/${b.id}`} className="text-sm underline decoration-chi-sky">View public page</Link>
              </div>

              <Section title="Live seats">
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-4xl font-bold tabular-nums" data-testid="open-seats">
                      {b.openSeats}
                      <span className="text-lg font-normal text-zinc-500"> / {b.maxOccupancy} open</span>
                    </p>
                    <div className="text-right">
                      <SeatBadge status={status} open={b.openSeats} max={b.maxOccupancy} />
                      <p className="mt-1 text-xs text-zinc-500">
                        {b.seatsUpdatedAt ? `Updated ${minutesAgo(b.seatsUpdatedAt)} min ago` : "Never updated"} · hides after 2h without an update
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ["-5", "−5"],
                      ["-1", "−1"],
                      ["1", "+1"],
                      ["5", "+5"],
                      ["full", "We're full"],
                      ["empty", "All seats open"],
                    ].map(([op, label]) => (
                      <form key={op} action={updateSeats}>
                        <input type="hidden" name="businessId" value={b.id} />
                        <input type="hidden" name="op" value={op} />
                        <button className={btn} aria-label={`Seats ${label}`}>{label}</button>
                      </form>
                    ))}
                  </div>
                  <form action={updateSeats} className="flex items-end gap-2">
                    <input type="hidden" name="businessId" value={b.id} />
                    <input type="hidden" name="op" value="max" />
                    <label className="text-sm font-medium">
                      Max occupancy
                      <input name="max" type="number" min={1} defaultValue={b.maxOccupancy} className={input} />
                    </label>
                    <button className={btn}>Save</button>
                  </form>
                </Card>
              </Section>

              <Section title="Deals">
                <Card>
                  <form action={postDeal} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
                    <input type="hidden" name="businessId" value={b.id} />
                    <label className="text-sm font-medium">
                      Deal
                      <input name="title" required maxLength={80} placeholder="e.g. 2-for-1 pastries" className={input} />
                    </label>
                    <label className="text-sm font-medium">
                      Details
                      <input name="details" maxLength={280} placeholder="Optional" className={input} />
                    </label>
                    <label className="text-sm font-medium">
                      Days live
                      <input name="days" type="number" min={1} max={60} defaultValue={7} className={input} />
                    </label>
                    <button className="rounded bg-chi-red px-4 py-2 text-sm font-semibold text-white">Post deal</button>
                  </form>
                </Card>
                <ul className="space-y-2">
                  {deals.map((d) => (
                    <li key={d.id}>
                      <Card className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{d.title}</p>
                          <p className="text-xs text-zinc-500">Ends {formatWhen(d.endsAt)}</p>
                        </div>
                        <form action={endDeal}>
                          <input type="hidden" name="dealId" value={d.id} />
                          <button className="text-sm text-red-700 hover:underline">End deal</button>
                        </form>
                      </Card>
                    </li>
                  ))}
                </ul>
              </Section>

              <Section title="Happy hours">
                <ul className="space-y-2">
                  {b.happyHours.map((h, i) => (
                    <li key={i}>
                      <Card>
                        <p className="font-medium">{h.deal}</p>
                        <p className="text-sm text-zinc-500">{dayNames(h.days)}, {formatTime(h.start)} to {formatTime(h.end)}</p>
                      </Card>
                    </li>
                  ))}
                </ul>
                <Card>
                  <form action={addHappyHour} className="space-y-3">
                    <input type="hidden" name="businessId" value={b.id} />
                    <fieldset className="flex flex-wrap gap-3 text-sm">
                      <legend className="mb-1 font-medium">Days</legend>
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                        <label key={d} className="flex items-center gap-1">
                          <input type="checkbox" name="days" value={i} /> {d}
                        </label>
                      ))}
                    </fieldset>
                    <div className="grid gap-3 sm:grid-cols-[auto_auto_1fr_auto] sm:items-end">
                      <label className="text-sm font-medium">From<input name="start" type="time" required className={input} /></label>
                      <label className="text-sm font-medium">To<input name="end" type="time" required className={input} /></label>
                      <label className="text-sm font-medium">Deal<input name="deal" required maxLength={120} className={input} /></label>
                      <button className={btn}>Add happy hour</button>
                    </div>
                  </form>
                </Card>
              </Section>
            </div>
          );
        })}

        {unclaimed.length > 0 && (
          <Section title="Unclaimed businesses">
            <ul className="space-y-2">
              {unclaimed.map((b) => (
                <li key={b.id}>
                  <Link href={`/business/${b.id}`} className="underline decoration-chi-sky">{b.name}</Link>
                  <span className="text-sm text-zinc-500"> · {b.address}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </main>
    </>
  );
}
