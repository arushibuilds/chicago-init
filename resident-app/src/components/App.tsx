"use client";

import {
  BookmarkSimpleIcon,
  CalendarStarIcon,
  CompassIcon,
  HouseIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { go, useData, useRoute, useSaved, type TabId } from "@/lib/store";
import { useNow } from "@/lib/time";
import type { Intent } from "@/lib/types";
import { PlaceView } from "./PlaceView";
import { EMPTY_FILTERS, EventsView, ExploreView, HomeView, SavedView, type Filters } from "./views";

const TABS: { id: TabId; label: string; Icon: Icon }[] = [
  { id: "home", label: "Home", Icon: HouseIcon },
  { id: "explore", label: "Explore", Icon: CompassIcon },
  { id: "events", label: "Events", Icon: CalendarStarIcon },
  { id: "saved", label: "Saved", Icon: BookmarkSimpleIcon },
];

function BottomNav({ active }: { active: TabId }) {
  const savedCount = useSaved().length;
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-[3px] border-line bg-plum">
      <ul className="mx-auto grid max-w-2xl grid-cols-4 gap-2 px-3 pt-2">
        {TABS.map((t) => {
          const on = t.id === active;
          return (
            <li key={t.id}>
              <a
                href={`#/${t.id}`}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold ${on ? "press bg-sun text-line" : "text-haze hover:text-cream"}`}
              >
                <span className="relative">
                  <t.Icon size={24} weight={on ? "fill" : "bold"} aria-hidden />
                  {t.id === "saved" && savedCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-5 place-items-center rounded-full border-2 border-line bg-bubble px-1 text-[10px] leading-4 text-line">
                      {savedCount}
                    </span>
                  )}
                </span>
                {t.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline support is a bonus; the app works without it.
    });
  }, []);
  return null;
}

export function App() {
  const data = useData();
  const now = useNow();
  const route = useRoute();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  const pickIntent = (intent: Intent) => {
    setFilters({ ...EMPTY_FILTERS, intent });
    go("explore");
  };

  const place = route.placeId && data ? data.businesses.find((b) => b.id === route.placeId) : null;

  return (
    <>
      <RegisterServiceWorker />
      <header className="pt-safe sticky top-0 z-20 border-b-[3px] border-line bg-ink/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <a href="#/home" className="font-display text-2xl font-extrabold tracking-tight">
            Chi<span className="text-sun">-</span>init
          </a>
          <span className="rounded-full border-2 border-line bg-mint px-2.5 py-0.5 text-xs font-bold text-line">Third spaces</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-6 pb-32">
        {!data || now === null ? (
          <p className="py-24 text-center font-display text-2xl text-haze" role="status">
            Finding places
          </p>
        ) : route.placeId ? (
          place ? (
            <PlaceView b={place} events={data.events} now={now} />
          ) : (
            <div className="sticker rounded-2xl p-6">
              <p className="font-display text-xl font-bold">We couldn&apos;t find that place.</p>
              <button type="button" onClick={() => go("explore")} className="press mt-4 rounded-xl bg-sun px-4 py-2 font-bold text-line">
                Explore places
              </button>
            </div>
          )
        ) : (
          <>
            {route.tab === "home" && <HomeView businesses={data.businesses} now={now} pickIntent={pickIntent} />}
            {route.tab === "explore" && (
              <ExploreView businesses={data.businesses} now={now} filters={filters} setFilters={setFilters} />
            )}
            {route.tab === "events" && <EventsView businesses={data.businesses} events={data.events} now={now} />}
            {route.tab === "saved" && <SavedView businesses={data.businesses} now={now} />}
          </>
        )}
        <p className="mt-10 text-center text-xs text-haze">Demo data. Every business shown is fictional.</p>
      </main>

      <BottomNav active={route.tab} />
    </>
  );
}
