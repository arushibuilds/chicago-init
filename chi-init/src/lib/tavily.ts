/**
 * Tavily placeholder.
 *
 * Two jobs from the brief:
 *   1. Entity: build a local business profile of the shop from the web.
 *   2. Research: pull local events, promotions, event organizers, and
 *      community groups the owner could partner with.
 *
 * Right now both return demo data.
 * To link Tavily:
 *   1. Add TAVILY_API_KEY to .env.local (see .env.example).
 *   2. Replace the TODO blocks below with real Tavily calls.
 *   3. Map the results into the return types. Keep the shapes so the UI
 *      does not change.
 *
 * Keep this file server-only. The key must never reach the browser.
 */

import type { CategoryId } from "./types";

export interface EntityProfile {
  name: string;
  category: CategoryId;
  neighborhood: string;
  address: string;
  hours: string;
  since?: number;
  blurb: string;
  sources: { title: string; url: string }[];
}

export interface PartnerLead {
  kind: "Community group" | "Event organizer" | "Promotion" | "Local event";
  name: string;
  detail: string;
  url: string;
}

export interface TavilyResult<T> {
  /** false until a real Tavily key and call are wired in. */
  linked: boolean;
  data: T;
}

export const tavilyLinked = () => Boolean(process.env.TAVILY_API_KEY);

function guessCategory(name: string): CategoryId {
  const n = name.toLowerCase();
  if (/(coffee|caf|espresso|tea|roast)/.test(n)) return "cafe";
  if (/(book|page|read|librar)/.test(n)) return "books";
  if (/(game|card|dice|hobby|comic)/.test(n)) return "games";
  if (/(commons|social|space|studio|lounge|hub|club)/.test(n)) return "third";
  return "food";
}

export async function tavilyEntity(name: string, neighborhood: string): Promise<TavilyResult<EntityProfile>> {
  // TODO(tavily): search the web for `${name} ${neighborhood} Chicago` and
  // extract address, hours, founding year, and a one-line description.
  // const res = await fetch(TAVILY_ENDPOINT, { headers: { Authorization: `Bearer ${process.env.TAVILY_API_KEY}` }, ... })

  await new Promise((r) => setTimeout(r, 700));
  return {
    linked: false,
    data: {
      name,
      category: guessCategory(name),
      neighborhood,
      address: "",
      hours: "",
      blurb: `A neighborhood favorite in ${neighborhood || "Chicago"}.`,
      sources: [],
    },
  };
}

export async function tavilyResearch(neighborhood: string, category: CategoryId): Promise<TavilyResult<PartnerLead[]>> {
  // TODO(tavily): research `${neighborhood} Chicago` for upcoming events,
  // active promotions, event organizers, and community groups that fit
  // this category. Return the best 4 to 6 leads with source URLs.

  await new Promise((r) => setTimeout(r, 700));
  const hood = neighborhood || "your neighborhood";
  const leads: PartnerLead[] = [
    {
      kind: "Community group",
      name: `${hood} Neighbors Association`,
      detail: "Monthly meetings looking for a host venue.",
      url: "#",
    },
    {
      kind: "Event organizer",
      name: "Open Mic Collective",
      detail: "Independent host booking spaces for weeknight shows.",
      url: "#",
    },
    {
      kind: "Local event",
      name: `${hood} winter market`,
      detail: "Vendors and pop-up partners wanted for next month.",
      url: "#",
    },
    {
      kind: "Promotion",
      name: "Shop small passport",
      detail: `Stamp card that sends customers between ${category === "food" ? "restaurants" : "shops"} on the same block.`,
      url: "#",
    },
  ];
  return { linked: false, data: leads };
}
