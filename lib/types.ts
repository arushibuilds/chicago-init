export type Role = "local" | "owner" | "host";

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  homeNeighborhood: string;
  businessIds: string[];
};

export type Neighborhood = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

export type HappyHour = {
  days: number[]; // 0 = Sunday
  start: string; // "15:00", Chicago time
  end: string;
  deal: string;
};

export type Business = {
  id: string;
  name: string;
  category: "cafe" | "bar" | "bookstore" | "coworking" | "bakery" | "market" | "venue";
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  description: string;
  claimedBy: string | null;
  maxOccupancy: number;
  openSeats: number;
  seatsUpdatedAt: string | null;
  happyHours: HappyHour[];
  venue: { capacity: number; spaceType: string; amenities: string[] } | null;
};

export type Deal = {
  id: string;
  businessId: string;
  title: string;
  details: string;
  endsAt: string;
  createdAt: string;
};

export type ChiEvent = {
  id: string;
  title: string;
  businessId: string;
  hostId: string | null;
  hostName: string;
  category: string;
  description: string;
  startsAt: string;
  endsAt: string;
};

export type DB = {
  neighborhoods: Neighborhood[];
  users: User[];
  businesses: Business[];
  deals: Deal[];
  events: ChiEvent[];
};
