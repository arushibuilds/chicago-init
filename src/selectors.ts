import { happyHourNow } from "./store";
import { chicagoClock } from "./time";
import type { Business, State } from "./types";

export type Scope = { state: State; now: Date };

export const inHood = (s: State, n: string) => s.neighborhood === "All" || n === s.neighborhood;

export function upcomingEvents({ state, now }: Scope) {
  const startOfToday = new Date(now.getTime() - 12 * 3600000);
  return state.events
    .filter((e) => inHood(state, e.neighborhood) && new Date(e.startsAt) >= (e.allDay ? startOfToday : now))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function activeDeals({ state, now }: Scope) {
  const biz = new Map(state.businesses.map((b) => [b.id, b]));
  return state.deals
    .filter((d) => new Date(d.endsAt) > now)
    .map((d) => ({ deal: d, business: biz.get(d.businessId)! }))
    .filter((x) => x.business && inHood(state, x.business.neighborhood))
    .sort((a, b) => b.deal.createdAt.localeCompare(a.deal.createdAt));
}


/** Every business with a happy hour today; live = running this minute. */
export function happyHoursToday({ state, now }: Scope) {
  const { day } = chicagoClock(now);
  return state.businesses
    .filter((b) => inHood(state, b.neighborhood))
    .flatMap((b) => {
      const hh = b.happyHours.find((h) => h.days.includes(day));
      return hh ? [{ business: b, hh, live: happyHourNow(b, now) !== null }] : [];
    })
    .sort((a, b) => Number(b.live) - Number(a.live) || a.hh.start.localeCompare(b.hh.start));
}

export const isThirdSpace = (b: Business) =>
  b.amenities.wifi || b.amenities.outlets || b.amenities.quiet || /cafe|coffee|book|library|community|tea/i.test(b.category);

