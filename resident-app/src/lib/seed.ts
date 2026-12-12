import { dateKey } from "./time";
import type { Business, EventItem } from "./types";

/**
 * Demo data, copied from the owner Portal's seed so both apps show the same places.
 * Every business here is fictional. Neighborhoods are real Chicago community areas.
 * Times are relative to `now` so the demo always has something live.
 * The `space` attributes are new in this app and will move to the shared backend.
 */
export function makeSeed(now: number): { businesses: Business[]; events: EventItem[] } {
  const min = 60 * 1000;
  const dayMs = 24 * 60 * min;
  const day = (offset: number) => dateKey(now + offset * dayMs);
  const every = [0, 1, 2, 3, 4, 5, 6];

  const businesses: Business[] = [
    {
      id: "masa-madre",
      name: "Masa Madre Kitchen",
      category: "food",
      neighborhood: "Pilsen",
      address: "1820 S Blue Island Ave",
      hours: "11am to 11pm",
      since: 1987,
      blurb: "Hand-pressed tortillas and a back room that fits a whole family.",
      story:
        "Rosa Delgado opened the kitchen with two comals and her mother's recipes. Her son runs the line now. The tortillas are still pressed by hand every morning.",
      milestones: [
        { year: 1987, text: "Opens with six tables on Blue Island" },
        { year: 2003, text: "Adds the back room for parties" },
        { year: 2021, text: "Second generation takes over" },
      ],
      tags: ["Kid-friendly", "Accessible", "Outdoor seating"],
      capacity: 48,
      seats: { status: "filling", updatedAt: now - 12 * min },
      specials: [
        { id: "s1", title: "Happy hour", deal: "$5 micheladas and half-off elote", days: every, start: "15:00", end: "23:00" },
      ],
      flash: { text: "Free churros with any entrée for the next hour", endsAt: now + 47 * min },
      claimed: true,
      space: { goodFor: ["friends", "kids"], noise: "lively", costToStay: "purchase", lingering: "busy-limits", groupFriendly: true, source: "owner", verifiedAt: now - 3 * dayMs },
    },
    {
      id: "two-flat",
      name: "Two Flat Coffee",
      category: "cafe",
      neighborhood: "Logan Square",
      address: "2611 N Milwaukee Ave",
      hours: "7am to 9pm",
      since: 2014,
      blurb: "Roasted in the basement, poured upstairs.",
      story:
        "Two neighbors bought a two-flat and turned the ground floor into a café. The roaster lives in the basement. Regulars know the dog's name.",
      milestones: [
        { year: 2014, text: "First pour on Milwaukee Ave" },
        { year: 2019, text: "Starts roasting in-house" },
      ],
      tags: ["Wi-Fi", "Outlets", "Pet-friendly"],
      capacity: 30,
      seats: { status: "open", updatedAt: now - 5 * min },
      specials: [
        { id: "s2", title: "Happy hour", deal: "Any latte $3", days: [1, 2, 3, 4, 5], start: "14:00", end: "17:00" },
        { id: "s3", title: "Night owl", deal: "Free refill on drip after 7pm", days: every, start: "19:00", end: "21:00" },
      ],
      claimed: true,
      space: { goodFor: ["work", "study", "meet"], noise: "moderate", costToStay: "purchase", lingering: "welcome", groupFriendly: false, source: "owner", verifiedAt: now - 1 * dayMs },
    },
    {
      id: "commons-47",
      name: "The Commons on 47th",
      category: "third",
      neighborhood: "Bronzeville",
      address: "410 E 47th St",
      hours: "8am to 10pm",
      since: 2019,
      blurb: "A front room for the neighborhood. Come in and stay a while.",
      story:
        "A former bank lobby turned into a room anyone can use. Students study here after school. Neighbors host meetings, open mics, and job fairs.",
      milestones: [
        { year: 2019, text: "Doors open in the old bank lobby" },
        { year: 2024, text: "Adds free evening workshops" },
      ],
      tags: ["Wi-Fi", "Outlets", "Quiet", "Accessible", "Late hours"],
      capacity: 60,
      seats: { status: "open", updatedAt: now - 20 * min },
      specials: [
        { id: "s4", title: "Free desk day", deal: "Desks free all day for students", days: [2, 4], start: "08:00", end: "22:00" },
      ],
      claimed: true,
      space: { goodFor: ["work", "study", "meet", "friends"], noise: "quiet", costToStay: "free", lingering: "welcome", groupFriendly: true, source: "owner", verifiedAt: now - 2 * dayMs },
    },
    {
      id: "dog-eared",
      name: "Dog-Eared Pages",
      category: "books",
      neighborhood: "Andersonville",
      address: "5320 N Clark St",
      hours: "10am to 8pm",
      since: 1962,
      blurb: "Used, rare, and loved books, three floors deep.",
      story:
        "The Lindqvist family has run this shop for three generations. The creaky stairs are original. The cat is not, but she acts like it.",
      milestones: [
        { year: 1962, text: "Opens as a lending library and shop" },
        { year: 1988, text: "Buys the building next door" },
        { year: 2015, text: "Third generation takes the keys" },
      ],
      tags: ["Quiet", "Pet-friendly"],
      capacity: 12,
      seats: { status: "open", updatedAt: now - 30 * min },
      specials: [
        { id: "s5", title: "Used book Tuesday", deal: "All used books 30% off", days: [2], start: "10:00", end: "20:00" },
        { id: "s6", title: "Paperback hour", deal: "Buy two paperbacks, get one free", days: every, start: "17:00", end: "20:00" },
      ],
      flash: { text: "Blind date with a book, $5 each until close", endsAt: now + 2 * 60 * min },
      claimed: true,
      space: { goodFor: ["study"], noise: "quiet", costToStay: "free", lingering: "no-laptops", groupFriendly: false, source: "admin", verifiedAt: now - 20 * dayMs },
    },
    {
      id: "critical-hit",
      name: "Critical Hit Games",
      category: "games",
      neighborhood: "Avondale",
      address: "3046 W Belmont Ave",
      hours: "Noon to midnight",
      since: 2008,
      blurb: "Board games, trading cards, and twenty tables to play on.",
      story:
        "Started as a card table in a garage. Now it runs the longest weekly league on the Northwest Side. Bring your deck or borrow ours.",
      milestones: [
        { year: 2008, text: "First Friday Night Magic in the garage" },
        { year: 2012, text: "Moves to Belmont with eight tables" },
        { year: 2022, text: "Expands to twenty tables" },
      ],
      tags: ["Late hours", "Wi-Fi", "Kid-friendly"],
      capacity: 20,
      seats: { status: "filling", updatedAt: now - 8 * min },
      specials: [
        { id: "s7", title: "Half-price table night", deal: "Table fees half off", days: [3], start: "17:00", end: "23:59" },
        { id: "s8", title: "Open play", deal: "Library games free to play", days: every, start: "12:00", end: "23:59" },
      ],
      flash: { text: "Two open seats at tonight's draft. Walk-ins welcome", endsAt: now + 25 * min },
      claimed: true,
      space: { goodFor: ["friends", "meet", "kids"], noise: "lively", costToStay: "pass", lingering: "welcome", groupFriendly: true, source: "owner", verifiedAt: now - 4 * dayMs },
    },
    {
      id: "lake-effect",
      name: "Lake Effect Tavern",
      category: "food",
      neighborhood: "South Shore",
      address: "7101 S Exchange Ave",
      hours: "4pm to 2am",
      since: 1951,
      blurb: "Burgers, jukebox, and the warmest bar on 71st.",
      story:
        "The same oak bar since 1951. The jukebox still takes quarters. Three owners in seventy years, and every one kept the fish fry.",
      milestones: [
        { year: 1951, text: "First pint poured on 71st" },
        { year: 1979, text: "The jukebox arrives" },
        { year: 2010, text: "Current owners buy the bar from the founder's grandson" },
      ],
      tags: ["Late hours", "Accessible"],
      capacity: 70,
      seats: { status: "full", updatedAt: now - 90 * min },
      specials: [
        { id: "s9", title: "Happy hour", deal: "$4 drafts and $6 burgers", days: [1, 2, 3, 4, 5], start: "16:00", end: "19:00" },
        { id: "s10", title: "Friday fish fry", deal: "All-you-can-eat perch $15", days: [5], start: "17:00", end: "22:00" },
      ],
      claimed: true,
      space: { goodFor: ["friends", "meet"], noise: "lively", costToStay: "purchase", lingering: "welcome", groupFriendly: true, source: "resident", verifiedAt: now - 9 * dayMs },
    },
    {
      id: "leaf-ladle",
      name: "Leaf & Ladle Tea House",
      category: "cafe",
      neighborhood: "Chinatown",
      address: "2172 S Archer Ave",
      hours: "9am to 9pm",
      since: 1979,
      blurb: "Loose-leaf tea, soup dumplings, and big windows on Archer.",
      story:
        "Mrs. Chen brought her tea from Fujian and her dumpling recipe from her aunt. The window seats are still the best in Chinatown.",
      milestones: [
        { year: 1979, text: "Opens on Archer Ave" },
        { year: 2008, text: "Adds the dumpling counter" },
      ],
      tags: ["Quiet", "Kid-friendly", "Accessible"],
      capacity: 26,
      seats: { status: "open", updatedAt: now - 3 * min },
      specials: [
        { id: "s11", title: "Happy hour", deal: "Pot of tea and four dumplings $9", days: every, start: "15:00", end: "18:00" },
      ],
      claimed: false,
      space: { goodFor: ["study", "kids", "friends"], noise: "quiet", costToStay: "purchase", lingering: "busy-limits", groupFriendly: true, source: "admin", verifiedAt: now - 35 * dayMs },
    },
    {
      id: "second-story",
      name: "Second Story Books",
      category: "books",
      neighborhood: "Hyde Park",
      address: "1450 E 57th St",
      hours: "10am to 9pm",
      since: 1971,
      blurb: "Philosophy, poetry, and a reading room above the shop.",
      story:
        "Started by two grad students with a box of their own books. Professors still trade in their review copies. The upstairs reading room is free and always open during hours.",
      milestones: [
        { year: 1971, text: "Opens on 57th Street" },
        { year: 1996, text: "Opens the upstairs reading room" },
      ],
      tags: ["Quiet", "Wi-Fi", "Outlets"],
      capacity: 16,
      seats: { status: "off", updatedAt: now - 10 * min },
      specials: [],
      claimed: true,
      space: { goodFor: ["study", "work"], noise: "quiet", costToStay: "free", lingering: "welcome", groupFriendly: false, source: "owner", verifiedAt: now - 6 * dayMs },
    },
    {
      id: "uptown-stitch",
      name: "Uptown Stitch & Social",
      category: "third",
      neighborhood: "Uptown",
      address: "4710 N Broadway",
      hours: "10am to 10pm",
      since: 2021,
      blurb: "Craft tables, sewing machines, and tea. No purchase needed.",
      story:
        "A sewing teacher opened her studio to the block during the pandemic. It never closed again. Anyone can drop in and make something.",
      milestones: [
        { year: 2021, text: "Opens as a pop-up mending circle" },
        { year: 2023, text: "Signs a five-year lease" },
      ],
      tags: ["Kid-friendly", "Quiet", "Accessible"],
      capacity: 24,
      seats: { status: "filling", updatedAt: now - 15 * min },
      specials: [
        { id: "s12", title: "Mend night", deal: "Free sewing machine time", days: every, start: "18:00", end: "22:00" },
      ],
      claimed: false,
      space: { goodFor: ["meet", "kids", "friends"], noise: "moderate", costToStay: "free", lingering: "welcome", groupFriendly: true, source: "resident", verifiedAt: now - 12 * dayMs },
    },
  ];

  const events: EventItem[] = [
    { id: "e1", businessId: "critical-hit", title: "Friday draft night", date: day(0), start: "19:00", end: "23:00", host: "Critical Hit Games", hostIsVenue: true, price: "$15" },
    { id: "e2", businessId: "lake-effect", title: "Soul and blues jukebox night", date: day(0), start: "20:00", end: "01:00", host: "DJ Tasha Monroe", hostIsVenue: false, price: "Free" },
    { id: "e3", businessId: "dog-eared", title: "Poetry reading: Lake Michigan voices", date: day(1), start: "18:30", end: "20:00", host: "Andersonville Writers Circle", hostIsVenue: false, price: "Free" },
    { id: "e4", businessId: "commons-47", title: "Small business office hours", date: day(1), start: "17:00", end: "19:00", host: "Bronzeville Business Alliance", hostIsVenue: false, price: "Free" },
    { id: "e5", businessId: "masa-madre", title: "Tamale-making class", date: day(2), start: "14:00", end: "16:00", host: "Masa Madre Kitchen", hostIsVenue: true, price: "$25" },
    { id: "e6", businessId: "two-flat", title: "Trivia in the two-flat", date: day(3), start: "19:00", end: "21:00", host: "Quiz Kid Productions", hostIsVenue: false, price: "Free" },
    { id: "e7", businessId: "second-story", title: "Book club: Chicago novels", date: day(4), start: "18:00", end: "19:30", host: "Second Story Books", hostIsVenue: true, price: "Free" },
    { id: "e8", businessId: "uptown-stitch", title: "Quilting for beginners", date: day(5), start: "11:00", end: "13:00", host: "Uptown Stitch & Social", hostIsVenue: true, price: "$10" },
    { id: "e9", businessId: "leaf-ladle", title: "Tea tasting with a Fujian grower", date: day(6), start: "15:00", end: "16:30", host: "Leaf & Ladle Tea House", hostIsVenue: true, price: "$12" },
  ];

  return { businesses, events };
}
