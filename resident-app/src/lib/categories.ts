import {
  ArmchairIcon,
  BabyIcon,
  BookOpenTextIcon,
  CoffeeIcon,
  DiceFiveIcon,
  ForkKnifeIcon,
  HandWavingIcon,
  LaptopIcon,
  UsersThreeIcon,
  type Icon,
} from "@phosphor-icons/react";
import type { CategoryId, CostToStay, Intent, Lingering, Noise } from "./types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  Icon: Icon;
  seatNoun: string;
}

/** Same categories and colors as the owner Portal. */
export const CATEGORIES: CategoryMeta[] = [
  { id: "food", label: "Food spaces", color: "#ff6b4a", Icon: ForkKnifeIcon, seatNoun: "Seats" },
  { id: "cafe", label: "Cafés", color: "#ffd23f", Icon: CoffeeIcon, seatNoun: "Seats" },
  { id: "third", label: "Third spaces", color: "#3ddc97", Icon: ArmchairIcon, seatNoun: "Desks" },
  { id: "books", label: "Bookstores", color: "#ff5d8f", Icon: BookOpenTextIcon, seatNoun: "Reading nooks" },
  { id: "games", label: "Games and cards", color: "#4cc9f0", Icon: DiceFiveIcon, seatNoun: "Play tables" },
];

export const CATEGORY: Record<CategoryId, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryMeta>;

export interface IntentMeta {
  id: Intent;
  label: string;
  prompt: string;
  color: string;
  Icon: Icon;
}

export const INTENTS: IntentMeta[] = [
  { id: "work", label: "Get work done", prompt: "Wi-Fi, outlets, a table", color: "#4cc9f0", Icon: LaptopIcon },
  { id: "study", label: "Read or study", prompt: "Somewhere quiet", color: "#ff5d8f", Icon: BookOpenTextIcon },
  { id: "friends", label: "Hang with friends", prompt: "Room for the group", color: "#ff6b4a", Icon: UsersThreeIcon },
  { id: "meet", label: "Meet new people", prompt: "Regulars and events", color: "#3ddc97", Icon: HandWavingIcon },
  { id: "kids", label: "Bring the kids", prompt: "Space to wiggle", color: "#ffd23f", Icon: BabyIcon },
];

export const INTENT: Record<Intent, IntentMeta> = Object.fromEntries(
  INTENTS.map((i) => [i.id, i]),
) as Record<Intent, IntentMeta>;

export const NEIGHBORHOODS = [
  "Andersonville",
  "Avondale",
  "Bronzeville",
  "Chinatown",
  "Hyde Park",
  "Logan Square",
  "Pilsen",
  "South Shore",
  "Uptown",
];

/** Tags residents can filter on. Matches the Portal's amenity tags. */
export const FILTER_TAGS = ["Wi-Fi", "Outlets", "Quiet", "Late hours", "Kid-friendly", "Accessible"];

export const NOISE_TEXT: Record<Noise, string> = {
  quiet: "Quiet",
  moderate: "Some chatter",
  lively: "Lively",
};

export const COST_TEXT: Record<CostToStay, string> = {
  free: "Free to sit",
  purchase: "Buy something to stay",
  pass: "Day pass or table fee",
};

export const LINGER_TEXT: Record<Lingering, string> = {
  welcome: "Stay as long as you like",
  "busy-limits": "Time limits when busy",
  "no-laptops": "Laptops discouraged",
};
