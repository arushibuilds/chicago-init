import { isExpansionNeighborhood } from "../neighborhoods";
import type { State } from "../types";

const listingKey = (name: string, neighborhood: string) => `${neighborhood}:${name.trim().toLowerCase()}`;

/** Add new seed profiles without overwriting claims, live seats or app-created records. */
export function mergeExpansionBusinesses(saved: State, seed: State): State {
  const ids = new Set(saved.businesses.map((b) => b.id));
  const names = new Set(saved.businesses.map((b) => listingKey(b.name, b.neighborhood)));
  const additions = seed.businesses.filter((b) =>
    isExpansionNeighborhood(b.neighborhood) && !ids.has(b.id) && !names.has(listingKey(b.name, b.neighborhood)),
  );
  if (!additions.length) return saved;
  return {
    ...saved,
    businesses: [...saved.businesses, ...additions].sort((a, b) => a.name.localeCompare(b.name)),
  };
}
