import research from "./research.json";
import expansion from "./neighborhood-expansion.json";
import { chicagoToUtc } from "../time";
import { NEIGHBORHOODS, type Business, type ChiEvent, type Deal, type HappyHour, type Neighborhood, type Organizer, type State } from "../types";

/** Shape written by scripts/import-research.mjs from Tavily research output. */
type Research = {
  generatedAt: string;
  businesses: {
    name: string; neighborhood: string; address?: string; category?: string; description?: string;
    website?: string; hours?: string; sourceUrl?: string;
    amenities?: { wifi?: boolean; outlets?: boolean; quiet?: boolean };
    venue?: { spaceType: string; capacity?: number | null; amenities?: string[]; priceNote?: string };
  }[];
  promotions: {
    businessName: string; neighborhood: string; address?: string; title: string; details?: string;
    kind: "deal" | "happy_hour"; days?: string; start?: string; end?: string; endsOn?: string; sourceUrl?: string;
  }[];
  events: {
    title: string; neighborhood: string; venueName: string; date: string; time?: string; organizer?: string;
    category: string; description: string; price?: string; sourceUrl?: string;
  }[];
  organizers: { name: string; kind: string; neighborhood: string; focus: string; website?: string; sourceUrl?: string }[];
};

const R = research as Research;
const EXPANSION: Research["businesses"] = expansion.businesses;
const DAY_INDEX: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

export function toNeighborhood(s: string): Neighborhood {
  const hit = NEIGHBORHOODS.find((n) => s.toLowerCase().includes(n.toLowerCase()));
  return hit ?? "Logan Square";
}

/** "Mon-Fri", "Tue, Thu", "Daily" to weekday numbers. */
export function parseDays(s = ""): number[] {
  const t = s.toLowerCase();
  if (!t || /daily|every ?day|7 days/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  const range = t.match(/(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:-|to|through|–)\s*(sun|mon|tue|wed|thu|fri|sat)/);
  if (range) {
    const out: number[] = [];
    for (let d = DAY_INDEX[range[1]]; ; d = (d + 1) % 7) {
      out.push(d);
      if (d === DAY_INDEX[range[2]]) break;
    }
    return out.sort();
  }
  const days = [...t.matchAll(/(sun|mon|tue|wed|thu|fri|sat)/g)].map((m) => DAY_INDEX[m[1]]);
  return days.length ? [...new Set(days)].sort() : [0, 1, 2, 3, 4, 5, 6];
}

const validTime = (t?: string) => (t && /^\d{1,2}:\d\d$/.test(t) ? t.padStart(5, "0") : undefined);

export function initialState(): State {
  const businesses = new Map<string, Business>();
  const upsert = (name: string, neighborhood: string, patch: Partial<Business> = {}) => {
    const id = `b-${slug(name)}`;
    const existing = businesses.get(id);
    const base: Business = existing ?? {
      id, name, neighborhood: toNeighborhood(neighborhood), address: "", category: "local business", description: "",
      source: "web", amenities: { wifi: false, outlets: false, quiet: false }, claimedBy: null,
      maxOccupancy: null, openSeats: null, seatsUpdatedAt: null, happyHours: [], venue: null,
    };
    const merged = { ...base, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined && v !== "")) } as Business;
    businesses.set(id, merged);
    return merged;
  };

  for (const b of [...R.businesses, ...EXPANSION]) {
    upsert(b.name, b.neighborhood, {
      address: b.address, category: b.category, description: b.description, website: b.website, hours: b.hours, sourceUrl: b.sourceUrl,
      amenities: { wifi: !!b.amenities?.wifi, outlets: !!b.amenities?.outlets, quiet: !!b.amenities?.quiet },
      venue: b.venue
        ? { spaceType: b.venue.spaceType, capacity: b.venue.capacity ?? null, amenities: b.venue.amenities ?? [], priceNote: b.venue.priceNote ?? "", forRent: true, listedBy: null }
        : undefined,
    });
  }

  const deals: Deal[] = [];
  const fallbackEnd = new Date(new Date(R.generatedAt).getTime() + 21 * 86400000).toISOString();
  for (const p of R.promotions) {
    const b = upsert(p.businessName, p.neighborhood, { address: p.address, sourceUrl: p.sourceUrl });
    if (p.kind === "happy_hour" && validTime(p.start) && validTime(p.end)) {
      const hh: HappyHour = { days: parseDays(p.days), start: validTime(p.start)!, end: validTime(p.end)!, deal: p.title + (p.details ? `: ${p.details}` : "") };
      businesses.set(b.id, { ...b, happyHours: [...b.happyHours, hh] });
    } else {
      deals.push({
        id: `d-${slug(p.businessName)}-${slug(p.title)}`.slice(0, 80),
        businessId: b.id, title: p.title, details: p.details ?? "",
        endsAt: p.endsOn && /^\d{4}-\d\d-\d\d$/.test(p.endsOn) ? chicagoToUtc(p.endsOn, "23:59").toISOString() : fallbackEnd,
        createdAt: R.generatedAt, source: "web", sourceUrl: p.sourceUrl,
      });
    }
  }

  const events: ChiEvent[] = R.events
    .filter((e) => /^\d{4}-\d\d-\d\d$/.test(e.date))
    .map((e) => {
      const time = validTime(e.time);
      const venueId = `b-${slug(e.venueName)}`;
      return {
        id: `e-${slug(e.title)}-${e.date}`, title: e.title, neighborhood: toNeighborhood(e.neighborhood), venueName: e.venueName,
        businessId: businesses.has(venueId) ? venueId : null, organizer: e.organizer ?? "", category: e.category,
        description: e.description, price: e.price, startsAt: chicagoToUtc(e.date, time ?? "00:00").toISOString(),
        allDay: !time, source: "web" as const, sourceUrl: e.sourceUrl,
      };
    });

  const organizers: Organizer[] = R.organizers.map((o) => ({ id: `o-${slug(o.name)}`, ...o }));

  return {
    version: 1, persona: null, neighborhood: "All",
    businesses: [...businesses.values()].sort((a, b) => a.name.localeCompare(b.name)),
    deals, events, organizers, requests: [],
  };
}

export const RESEARCH_DATE = R.generatedAt;
