// Converts Tavily research output (tvly research run ... -o file.json) into src/data/research.json.
// Usage: node scripts/import-research.mjs <events.json> <places.json>
import fs from "node:fs";

const [eventsFile, placesFile] = process.argv.slice(2);
if (!eventsFile || !placesFile) throw new Error("Usage: node scripts/import-research.mjs <events.json> <places.json>");
const read = (f) => {
  const d = JSON.parse(fs.readFileSync(f, "utf8"));
  return { content: typeof d.content === "string" ? JSON.parse(d.content) : d.content, createdAt: d.created_at };
};
const ev = read(eventsFile);
const pl = read(placesFile);
const s = (v) => (typeof v === "string" ? v.trim() : "");
const today = new Date().toISOString().slice(0, 10);

const out = {
  generatedAt: new Date(ev.createdAt ?? Date.now()).toISOString(),
  businesses: [
    ...pl.content.third_spaces.map((t) => ({
      name: s(t.name), neighborhood: s(t.neighborhood), address: s(t.address), category: s(t.category), description: s(t.description),
      website: s(t.website), hours: s(t.hours), sourceUrl: s(t.source_url),
      amenities: { wifi: !!t.wifi, outlets: !!t.outlets, quiet: !!t.quiet },
    })),
    ...pl.content.venues.map((v) => ({
      name: s(v.name), neighborhood: s(v.neighborhood), address: s(v.address), category: "venue", sourceUrl: s(v.source_url),
      venue: { spaceType: s(v.space_type), capacity: Number.isInteger(v.capacity) ? v.capacity : null, amenities: (v.amenities ?? []).map(s).filter(Boolean), priceNote: s(v.price_note) },
    })),
  ].filter((b) => b.name),
  promotions: ev.content.promotions
    .map((p) => ({
      businessName: s(p.business_name), neighborhood: s(p.neighborhood), address: s(p.address), title: s(p.title), details: s(p.details),
      kind: p.kind === "happy_hour" ? "happy_hour" : "deal", days: s(p.days), start: s(p.start_time), end: s(p.end_time), endsOn: s(p.ends_on), sourceUrl: s(p.source_url),
    }))
    .filter((p) => p.businessName && p.title && (!p.endsOn || p.endsOn >= today)),
  events: ev.content.events
    .map((e) => ({
      title: s(e.title), neighborhood: s(e.neighborhood), venueName: s(e.venue_name), date: s(e.start_date), time: s(e.start_time),
      organizer: s(e.organizer), category: s(e.category) || "Community", description: s(e.description), price: s(e.price), sourceUrl: s(e.source_url),
    }))
    .filter((e) => e.title && /^\d{4}-\d\d-\d\d$/.test(e.date) && e.date >= today),
  organizers: pl.content.organizers
    .map((o) => ({ name: s(o.name), kind: s(o.kind), neighborhood: s(o.neighborhood), focus: s(o.focus), website: s(o.website), sourceUrl: s(o.source_url) }))
    .filter((o) => o.name),
};
fs.writeFileSync("src/data/research.json", JSON.stringify(out, null, 1) + "\n");
console.log(`Wrote src/data/research.json: ${out.businesses.length} places, ${out.promotions.length} promotions, ${out.events.length} events, ${out.organizers.length} organizers`);
