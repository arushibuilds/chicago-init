/**
 * Shared shapes. Business, Special, EventItem and SeatStatus match the owner
 * Portal (chi-init) field for field, so both apps can read the same backend.
 * `space` is new: the structured third-space attributes from the PRD.
 */

export type CategoryId = "food" | "cafe" | "third" | "books" | "games";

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
  hostIsVenue: boolean;
  price: string;
}

export interface FlashOffer {
  text: string;
  endsAt: number; // epoch ms
}

export interface Milestone {
  year: number;
  text: string;
}

/** What someone wants to do right now. Drives the home screen. */
export type Intent = "work" | "study" | "friends" | "meet" | "kids";

export type Noise = "quiet" | "moderate" | "lively";
export type CostToStay = "free" | "purchase" | "pass";
export type Lingering = "welcome" | "busy-limits" | "no-laptops";
export type AttributeSource = "admin" | "owner" | "resident";

/** Third-space attributes. Answers "what is it like to spend time here?" */
export interface SpaceInfo {
  goodFor: Intent[];
  noise: Noise;
  costToStay: CostToStay;
  lingering: Lingering;
  groupFriendly: boolean;
  /** Who last set these attributes, and when. Per-attribute sources come with the backend. */
  source: AttributeSource;
  verifiedAt: number;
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
  space: SpaceInfo;
}
