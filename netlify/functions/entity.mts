// Tavily entity: draft a local business profile from the web.
// GET /api/entity?name=Gaslight%20Coffee%20Roasters&neighborhood=Logan%20Square
// Needs TAVILY_API_KEY in the Netlify site's environment variables.

const NEIGHBORHOODS = ["Logan Square", "Wicker Park", "Pilsen"];
const ADDRESS = /\b\d{2,5}\s+(?:[NSEW]\.?\s+)?[A-Z][A-Za-z0-9.' ]{1,40}?\s(?:Ave(?:nue)?|St(?:reet)?|Blvd|Boulevard|Rd|Road|Dr(?:ive)?|Pl(?:ace)?|Ct|Court|Pkwy|Parkway)\.?(?:,?\s*Chicago(?:,?\s*IL)?(?:,?\s*\d{5})?)?/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });

export default async (req: Request) => {
  const url = new URL(req.url);
  const name = (url.searchParams.get("name") ?? "").trim().slice(0, 80);
  const neighborhood = url.searchParams.get("neighborhood") ?? "";
  if (name.length < 2) return json({ error: "Enter a business name first." }, 400);
  if (!NEIGHBORHOODS.includes(neighborhood)) return json({ error: "Unknown neighborhood." }, 400);

  const key = process.env.TAVILY_API_KEY;
  if (!key) return json({ error: "Web profiles are not set up yet: add TAVILY_API_KEY in Netlify." }, 503);

  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      query: `${name}, ${neighborhood}, Chicago: what is it, street address, hours, what it offers`,
      search_depth: "advanced",
      include_answer: "advanced",
      max_results: 5,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) return json({ error: `Tavily search failed (${res.status}).` }, 502);
  const data = (await res.json()) as { answer?: string; results?: { title: string; url: string; content: string }[] };
  const results = data.results ?? [];
  const text = [data.answer ?? "", ...results.map((r) => r.content)].join("\n");
  // Official site: the domain contains the name's first distinctive word (not directories that merely mention it).
  const first = name.toLowerCase().split(/\W+/).find((w) => w.length > 2 && !["the", "cafe", "bar"].includes(w)) ?? "";
  const official = results.find((r) => first && new URL(r.url).hostname.replace(/^www\./, "").split(".")[0].includes(first));

  return json({
    name,
    summary: trimToSentence((data.answer ?? results[0]?.content ?? "").trim(), 600),
    address: text.match(ADDRESS)?.[0]?.trim() ?? "",
    website: official?.url ?? "",
    sources: results.map((r) => ({ title: r.title, url: r.url })),
  });
};

// Cut at the last full sentence that fits, so drafts never end mid-word.
function trimToSentence(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > max / 2 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}...`;
}

export const config = { path: "/api/entity" };
