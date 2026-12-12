import { hashPassword } from "./password";
import type { DB } from "./types";

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

/** Demo data. Business names are fictional. Dates are relative to when the seed runs. */
export function buildSeed(now = new Date()): DB {
  const at = (minutesFromNow: number) => new Date(now.getTime() + minutesFromNow * 60000).toISOString();
  const days = (n: number, hour = 19) => {
    const d = new Date(now.getTime() + n * 86400000);
    d.setUTCHours(hour + 6, 0, 0, 0); // roughly Chicago evening
    return d.toISOString();
  };
  const password = hashPassword("chicago");

  return {
    neighborhoods: [
      { id: "logan-square", name: "Logan Square", lat: 41.9235, lng: -87.7085 },
      { id: "wicker-park", name: "Wicker Park", lat: 41.9088, lng: -87.6796 },
      { id: "pilsen", name: "Pilsen", lat: 41.8565, lng: -87.656 },
    ],
    users: [
      { id: "u-local", email: "local@chi-init.demo", name: "Maya", role: "local", passwordHash: password, homeNeighborhood: "logan-square", businessIds: [] },
      { id: "u-owner", email: "owner@chi-init.demo", name: "Luis (Luna Cafe)", role: "owner", passwordHash: password, homeNeighborhood: "logan-square", businessIds: ["b-luna"] },
      { id: "u-host", email: "host@chi-init.demo", name: "Southside Makers Collective", role: "host", passwordHash: password, homeNeighborhood: "pilsen", businessIds: [] },
    ],
    businesses: [
      {
        id: "b-luna", name: "Luna Cafe", category: "cafe", neighborhood: "logan-square",
        address: "2611 N Milwaukee Ave", lat: 41.9229, lng: -87.7065,
        description: "Neighborhood cafe with big tables, fast wifi and plenty of outlets.",
        claimedBy: "u-owner", maxOccupancy: 40, openSeats: 14, seatsUpdatedAt: at(-8),
        happyHours: [{ days: WEEKDAYS, start: "15:00", end: "17:00", deal: "Half-price lattes and pastries" }],
        venue: { capacity: 35, spaceType: "Back room", amenities: ["Projector", "Wifi", "Coffee service"] },
      },
      {
        id: "b-boulevard", name: "Boulevard Tap", category: "bar", neighborhood: "logan-square",
        address: "3001 W Logan Blvd", lat: 41.9262, lng: -87.7072,
        description: "Local beer hall with long communal tables.",
        claimedBy: "seed-owner", maxOccupancy: 80, openSeats: 22, seatsUpdatedAt: at(-15),
        happyHours: [{ days: ALL_DAYS, start: "16:00", end: "19:00", deal: "$5 Chicago drafts, $8 burgers" }],
        venue: { capacity: 60, spaceType: "Private mezzanine", amenities: ["PA system", "Bar service"] },
      },
      {
        id: "b-paperleaf", name: "Paperleaf Books & Coffee", category: "bookstore", neighborhood: "logan-square",
        address: "2400 N Kedzie Ave", lat: 41.9204, lng: -87.7031,
        description: "Indie bookstore with a quiet reading nook and coffee bar.",
        claimedBy: "seed-owner", maxOccupancy: 25, openSeats: 3, seatsUpdatedAt: at(-30),
        happyHours: [], venue: null,
      },
      {
        id: "b-workshop", name: "Milwaukee Ave Workshop", category: "coworking", neighborhood: "wicker-park",
        address: "1550 N Milwaukee Ave", lat: 41.9097, lng: -87.6775,
        description: "Day-pass coworking and flexible event space.",
        claimedBy: "seed-owner", maxOccupancy: 60, openSeats: 31, seatsUpdatedAt: at(-5),
        happyHours: [],
        venue: { capacity: 120, spaceType: "Open loft", amenities: ["Projector", "Wifi", "Chairs for 100", "Kitchenette"] },
      },
      {
        id: "b-damen", name: "Damen Social", category: "bar", neighborhood: "wicker-park",
        address: "1600 N Damen Ave", lat: 41.91, lng: -87.6773,
        description: "Cocktail bar with board games and a patio.",
        claimedBy: null, maxOccupancy: 70, openSeats: 0, seatsUpdatedAt: at(-20),
        happyHours: [{ days: [2, 3, 4], start: "17:00", end: "19:00", deal: "$7 classic cocktails" }],
        venue: null,
      },
      {
        id: "b-division", name: "Division St Bakery", category: "bakery", neighborhood: "wicker-park",
        address: "1800 W Division St", lat: 41.9033, lng: -87.6772,
        description: "Family bakery, paczki every Friday.",
        claimedBy: null, maxOccupancy: 15, openSeats: 0, seatsUpdatedAt: null,
        happyHours: [], venue: null,
      },
      {
        id: "b-mercado", name: "18th Street Mercado", category: "market", neighborhood: "pilsen",
        address: "1100 W 18th St", lat: 41.8576, lng: -87.6588,
        description: "Indoor market with local food stalls and makers.",
        claimedBy: "seed-owner", maxOccupancy: 150, openSeats: 64, seatsUpdatedAt: at(-12),
        happyHours: [{ days: [5, 6], start: "14:00", end: "17:00", deal: "Two tacos and an agua fresca for $9" }],
        venue: { capacity: 200, spaceType: "Market hall", amenities: ["Vendor tables", "Stage", "Sound system"] },
      },
      {
        id: "b-halsted", name: "Halsted Hall", category: "venue", neighborhood: "pilsen",
        address: "1900 S Halsted St", lat: 41.8569, lng: -87.6466,
        description: "Converted warehouse for workshops, markets and shows.",
        claimedBy: "seed-owner", maxOccupancy: 250, openSeats: 250, seatsUpdatedAt: null,
        happyHours: [],
        venue: { capacity: 250, spaceType: "Warehouse floor", amenities: ["Stage", "Lighting rig", "Loading dock"] },
      },
    ],
    deals: [
      { id: "d-1", businessId: "b-luna", title: "Buy one, get one cold brew", details: "All day on any size.", endsAt: days(3), createdAt: at(-120) },
      { id: "d-2", businessId: "b-paperleaf", title: "20% off used books", details: "Winter shelf clear-out.", endsAt: days(10), createdAt: at(-600) },
      { id: "d-3", businessId: "b-boulevard", title: "Trivia night: free first round", details: "For teams of 4 or more, Wednesdays.", endsAt: days(14), createdAt: at(-300) },
      { id: "d-4", businessId: "b-division", title: "Dozen paczki for $18", details: "Pre-order by Thursday.", endsAt: days(5), createdAt: at(-60) },
      { id: "d-5", businessId: "b-workshop", title: "First day pass free", details: "New members only, show the app at the desk.", endsAt: days(30), createdAt: at(-900) },
      { id: "d-6", businessId: "b-mercado", title: "$1 off every stall", details: "Weekend market special.", endsAt: days(6), createdAt: at(-200) },
    ],
    events: [
      { id: "e-1", title: "Logan Square Open Mic", businessId: "b-boulevard", hostId: null, hostName: "Boulevard Tap", category: "Music", description: "Sign up at the bar, 10 minutes each.", startsAt: days(1, 19), endsAt: days(1, 22) },
      { id: "e-2", title: "Founders Coffee Hour", businessId: "b-luna", hostId: null, hostName: "Chicago Builders Club", category: "Networking", description: "Casual meetup for local founders and freelancers.", startsAt: days(2, 9), endsAt: days(2, 11) },
      { id: "e-3", title: "Wicker Park Pop-up Market", businessId: "b-workshop", hostId: null, hostName: "Wicker Makers", category: "Market", description: "20 local makers, art and vintage.", startsAt: days(3, 11), endsAt: days(3, 16) },
      { id: "e-4", title: "Screen Printing Workshop", businessId: "b-halsted", hostId: "u-host", hostName: "Southside Makers Collective", category: "Workshop", description: "Bring a shirt, leave with a print. All materials included.", startsAt: days(4, 13), endsAt: days(4, 16) },
      { id: "e-5", title: "Pilsen Taco Crawl", businessId: "b-mercado", hostId: null, hostName: "18th Street Mercado", category: "Food", description: "Five stalls, one ticket.", startsAt: days(5, 12), endsAt: days(5, 15) },
    ],
  };
}
