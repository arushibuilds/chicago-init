export type PersonaId = "resident" | "owner" | "seeker" | "venue" | "organizer";

export type Neighborhood = "Logan Square" | "Wicker Park" | "Pilsen";
export const NEIGHBORHOODS: Neighborhood[] = ["Logan Square", "Wicker Park", "Pilsen"];

/** Where a record came from: Tavily web research, a Tavily entity profile, or someone using the app. */
export type Source = "web" | "tavily-entity" | "app";

export type HappyHour = {
  days: number[]; // 0 = Sunday
  start: string; // "16:00", Chicago time
  end: string;
  deal: string;
};

export type Business = {
  id: string;
  name: string;
  neighborhood: Neighborhood;
  address: string;
  category: string;
  description: string;
  website?: string;
  hours?: string;
  sourceUrl?: string;
  source: Source;
  amenities: { wifi: boolean; outlets: boolean; quiet: boolean };
  /** Persona that claimed this profile, or null. */
  claimedBy: PersonaId | null;
  maxOccupancy: number | null;
  openSeats: number | null;
  seatsUpdatedAt: string | null;
  happyHours: HappyHour[];
  /** Space this business rents out for events, if any. */
  venue: VenueListing | null;
};

export type VenueListing = {
  spaceType: string;
  capacity: number | null;
  amenities: string[];
  priceNote: string;
  forRent: boolean;
  listedBy: PersonaId | null;
};

export type Deal = {
  id: string;
  businessId: string;
  title: string;
  details: string;
  endsAt: string;
  createdAt: string;
  source: Source;
  sourceUrl?: string;
};

export type ChiEvent = {
  id: string;
  title: string;
  neighborhood: Neighborhood;
  venueName: string;
  businessId: string | null;
  organizer: string;
  category: string;
  description: string;
  price?: string;
  startsAt: string;
  allDay: boolean;
  source: Source;
  sourceUrl?: string;
};

export type Organizer = {
  id: string;
  name: string;
  kind: string;
  neighborhood: string;
  focus: string;
  website?: string;
  sourceUrl?: string;
};

export type BookingRequest = {
  id: string;
  businessId: string;
  eventTitle: string;
  date: string;
  headcount: number;
  message: string;
  createdAt: string;
};

export type State = {
  version: number;
  persona: PersonaId | null;
  neighborhood: Neighborhood | "All";
  businesses: Business[];
  deals: Deal[];
  events: ChiEvent[];
  organizers: Organizer[];
  requests: BookingRequest[];
};
