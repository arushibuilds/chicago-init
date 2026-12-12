"use client";

import { useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { useNow } from "@/lib/time";
import type { CategoryId } from "@/lib/types";
import { OwnerView } from "./OwnerView";
import { TopBar, type Filters, type TabId } from "./TopBar";
import { DealsView, EventsView, SpacesView, StoriesView, TonightView } from "./views";

const EMPTY: Filters = { query: "", hood: "", hasRoom: false };

function Shell() {
  const [tab, setTab] = useState<TabId>("tonight");
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [cat, setCat] = useState<CategoryId | null>(null);
  const now = useNow();
  const { ready, resetDemo } = useStore();

  const clear = () => {
    setFilters(EMPTY);
    setCat(null);
  };
  const props = { now: now ?? 0, filters, cat, setCat, clear };

  return (
    <>
      <TopBar tab={tab} setTab={setTab} filters={filters} setFilters={setFilters} />
      <main className="mx-auto max-w-[110rem] px-4 py-8 sm:px-6">
        {!ready || now === null ? (
          <p className="py-24 text-center font-display text-2xl text-haze" role="status">
            Loading what is live
          </p>
        ) : (
          <>
            {tab === "tonight" && <TonightView {...props} />}
            {tab === "deals" && <DealsView {...props} />}
            {tab === "events" && <EventsView {...props} />}
            {tab === "spaces" && <SpacesView {...props} />}
            {tab === "stories" && <StoriesView {...props} />}
            {tab === "owner" && <OwnerView now={now} />}
          </>
        )}
      </main>
      <footer className="mx-auto flex max-w-[110rem] flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-10 text-sm text-haze sm:px-6">
        <p>Chi-init. Demo data. Every business shown is fictional.</p>
        <button type="button" onClick={resetDemo} className="underline hover:text-cream">
          Reset demo data
        </button>
      </footer>
    </>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
