export type CategoryId = "food" | "cafe" | "third" | "books" | "games";

/** One-tap seat states. "off" hides the meter (e.g. a bookstore with no nook). */
export type SeatStatus = "open" | "filling" | "full" | "off";

export interface Special {
  id: string;
  title: string;
  deal: string;
  /** 0 = Sunday ... 6 = Saturday */
  days: number[];
  start: string; // "HH:MM"
  end: string; // "HH:MM"
}

export interface EventItem {
  id: string;
  businessId: string;
  title: string;
  date: string; // "YYYY-MM-DD"
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  host: string;
  /** Hosts can be independent of the venue. */
  hostIsVenue: boolean;
  price: string; // "Free" or "$10"
}

export interface FlashOffer {
  text: string;
  endsAt: number; // epoch ms
}

export interface Milestone {
  year: number;
  text: string;
}

export interface Business {
  id: string;
  name: string;
  category: CategoryId;
  neighborhood: string;
  address: string;
  hours: string;
  since?: number;
  blurb: string;
  story: string;
  milestones: Milestone[];
  tags: string[];
  capacity: number;
  seats: { status: SeatStatus; updatedAt: number };
  specials: Special[];
  flash?: FlashOffer;
  claimed: boolean;
}

export type CardSize = "s" | "m" | "l";
