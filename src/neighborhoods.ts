/** The shared neighborhood catalog for the dashboard and the entity API. */
export const ORIGINAL_NEIGHBORHOODS = ["Logan Square", "Wicker Park", "Pilsen"] as const;

export const EXPANSION_NEIGHBORHOODS = [
  "Hyde Park", "Bronzeville", "Chinatown", "Little Village",
  "Andersonville", "Uptown", "Rogers Park", "Albany Park",
  "West Loop", "Lincoln Park", "South Shore", "Austin",
] as const;

export const NEIGHBORHOODS = [...ORIGINAL_NEIGHBORHOODS, ...EXPANSION_NEIGHBORHOODS] as const;
export type Neighborhood = (typeof NEIGHBORHOODS)[number];

export function isNeighborhood(value: string): value is Neighborhood {
  return NEIGHBORHOODS.some((name) => name === value);
}

export function isExpansionNeighborhood(value: string): boolean {
  return EXPANSION_NEIGHBORHOODS.some((name) => name === value);
}
