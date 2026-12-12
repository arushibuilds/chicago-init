import {
  ArmchairIcon,
  BookOpenTextIcon,
  CoffeeIcon,
  DiceFiveIcon,
  ForkKnifeIcon,
  type Icon,
} from "@phosphor-icons/react";
import type { CategoryId } from "./types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  /** What locals are looking for, used in the hero prompt. */
  prompt: string;
  color: string;
  Icon: Icon;
  /** What the seat toggle counts in this kind of space. */
  seatNoun: string;
  /** Food and cafés call repeating deals "Happy hour". */
  specialLabel: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "food",
    label: "Food spaces",
    prompt: "A bite and a drink",
    color: "#ff6b4a",
    Icon: ForkKnifeIcon,
    seatNoun: "Seats",
    specialLabel: "Happy hour",
  },
  {
    id: "cafe",
    label: "Cafés",
    prompt: "Coffee and a corner",
    color: "#ffd23f",
    Icon: CoffeeIcon,
    seatNoun: "Seats",
    specialLabel: "Happy hour",
  },
  {
    id: "third",
    label: "Third spaces",
    prompt: "Somewhere to just be",
    color: "#3ddc97",
    Icon: ArmchairIcon,
    seatNoun: "Desks",
    specialLabel: "Weekly special",
  },
  {
    id: "books",
    label: "Bookstores",
    prompt: "A book and a quiet nook",
    color: "#ff5d8f",
    Icon: BookOpenTextIcon,
    seatNoun: "Reading nooks",
    specialLabel: "Weekly special",
  },
  {
    id: "games",
    label: "Games and cards",
    prompt: "A table and a game",
    color: "#4cc9f0",
    Icon: DiceFiveIcon,
    seatNoun: "Play tables",
    specialLabel: "Weekly special",
  },
];

export const CATEGORY: Record<CategoryId, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryMeta>;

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

export const AMENITY_TAGS = [
  "Wi-Fi",
  "Outlets",
  "Quiet",
  "Kid-friendly",
  "Late hours",
  "Accessible",
  "Pet-friendly",
  "Outdoor seating",
];
