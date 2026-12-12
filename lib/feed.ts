import { chicagoClock, minutesAgo, toMinutes } from "./time";
import type { Business, DB, HappyHour, Neighborhood } from "./types";

export const STALE_AFTER_MIN = 120;

export function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type SeatStatus = { label: "Open" | "Filling up" | "Full" | "No live update"; tone: "green" | "amber" | "red" | "gray" };

export function seatStatus(b: Business, now = new Date()): SeatStatus {
  if (!b.seatsUpdatedAt || minutesAgo(b.seatsUpdatedAt, now) > STALE_AFTER_MIN) return { label: "No live update", tone: "gray" };
  if (b.openSeats <= 0) return { label: "Full", tone: "red" };
  if (b.openSeats / b.maxOccupancy < 0.25) return { label: "Filling up", tone: "amber" };
  return { label: "Open", tone: "green" };
}

export function activeHappyHour(b: Business, now = new Date()): HappyHour | null {
  const { day, minutes } = chicagoClock(now);
  return b.happyHours.find((h) => h.days.includes(day) && minutes >= toMinutes(h.start) && minutes < toMinutes(h.end)) ?? null;
}

/** Everything a logged-in user sees "around them", nearest first. */
export function buildFeed(db: DB, neighborhoodId: string | "all", now = new Date()) {
  const center: Neighborhood | undefined = db.neighborhoods.find((n) => n.id === neighborhoodId);
  const near = (b: Business) => (center ? milesBetween(center, b) : 0);
  const inScope = (b: Business) => neighborhoodId === "all" || b.neighborhood === neighborhoodId || near(b) <= 1.5;
  const biz = new Map(db.businesses.map((b) => [b.id, b]));
  const byDistance = <T extends { business: Business }>(xs: T[]) => xs.sort((a, b) => near(a.business) - near(b.business));
  const horizon = now.getTime() + 14 * 86400000;

  const events = db.events
    .map((e) => ({ ...e, business: biz.get(e.businessId)! }))
    .filter((e) => e.business && inScope(e.business) && new Date(e.endsAt) > now && new Date(e.startsAt).getTime() < horizon)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((e) => ({ ...e, miles: near(e.business) }));

  const deals = byDistance(
    db.deals
      .map((d) => ({ ...d, business: biz.get(d.businessId)! }))
      .filter((d) => d.business && inScope(d.business) && new Date(d.endsAt) > now),
  ).map((d) => ({ ...d, miles: near(d.business) }));

  const happyHoursNow = byDistance(
    db.businesses
      .filter(inScope)
      .map((business) => ({ business, happyHour: activeHappyHour(business, now) }))
      .filter((x): x is { business: Business; happyHour: HappyHour } => x.happyHour !== null),
  ).map((x) => ({ ...x, miles: near(x.business) }));

  const spots = byDistance(
    db.businesses.filter(inScope).map((business) => ({ business, status: seatStatus(business, now) })),
  )
    .sort((a, b) => rank(a.status) - rank(b.status))
    .map((x) => ({ ...x, miles: near(x.business) }));

  return { center, events, deals, happyHoursNow, spots };
}

const rank = (s: SeatStatus) => ({ green: 0, amber: 1, red: 2, gray: 3 })[s.tone];
