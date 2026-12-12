import type { PersonaId } from "./types";

export type Section = "overview" | "events" | "deals" | "happy" | "spaces" | "venues" | "community" | "business" | "myspace" | "host";

export const PERSONAS: { id: PersonaId; label: string; name: string; blurb: string; home: Section }[] = [
  { id: "resident", label: "Resident", name: "Maya", blurb: "See events and deals going on around you", home: "overview" },
  { id: "owner", label: "Business owner", name: "Luis", blurb: "Claim your profile and bring in more foot traffic", home: "business" },
  { id: "seeker", label: "Third-space seeker", name: "Dev", blurb: "Find a welcoming spot with wifi, outlets or quiet", home: "spaces" },
  { id: "venue", label: "Venue owner", name: "Rosa", blurb: "Rent out your space to local hosts", home: "myspace" },
  { id: "organizer", label: "Organizer", name: "Jordan", blurb: "Host an event and find a venue", home: "host" },
];

export const persona = (id: PersonaId) => PERSONAS.find((p) => p.id === id)!;
