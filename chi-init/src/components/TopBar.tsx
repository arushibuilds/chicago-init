"use client";

import {
  ArmchairIcon,
  CalendarStarIcon,
  LightningIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  MoonStarsIcon,
  ScrollIcon,
  StorefrontIcon,
  type Icon,
} from "@phosphor-icons/react";
import { NEIGHBORHOODS } from "@/lib/categories";

export type TabId = "tonight" | "deals" | "events" | "spaces" | "stories" | "owner";

export const TABS: { id: TabId; label: string; Icon: Icon }[] = [
  { id: "tonight", label: "Tonight", Icon: MoonStarsIcon },
  { id: "deals", label: "Deals", Icon: LightningIcon },
  { id: "events", label: "Events", Icon: CalendarStarIcon },
  { id: "spaces", label: "Spaces", Icon: ArmchairIcon },
  { id: "stories", label: "Stories", Icon: ScrollIcon },
  { id: "owner", label: "For owners", Icon: StorefrontIcon },
];

export interface Filters {
  query: string;
  hood: string;
  hasRoom: boolean;
}

/** One-tap switch. */
export function Toggle({
  on,
  onChange,
  label,
  className = "inline-flex",
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`${className} shrink-0 items-center gap-2 rounded-full py-1 pr-1 font-bold`}
    >
      <span
        className={`relative h-7 w-12 rounded-full border-[2.5px] border-line transition-colors ${on ? "bg-mint" : "bg-plum-2"}`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 size-[18px] rounded-full border-2 border-line bg-cream transition-[left] ${on ? "left-[22px]" : "left-0.5"}`}
        />
      </span>
      {label}
    </button>
  );
}

export function TopBar({
  tab,
  setTab,
  filters,
  setFilters,
}: {
  tab: TabId;
  setTab: (t: TabId) => void;
  filters: Filters;
  setFilters: (f: Filters) => void;
}) {
  const showTools = tab !== "owner";
  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <button type="button" onClick={() => setTab("tonight")} className="flex items-baseline gap-2 text-left">
          <span className="font-display text-3xl font-extrabold tracking-tight text-sun [text-shadow:3px_3px_0_#0b0a12]">
            Chi-init
          </span>
          <span className="hidden text-sm text-haze lg:inline">where Chicago goes to get local</span>
        </button>

        {showTools && (
          <Toggle
            className="ml-auto inline-flex sm:hidden"
            on={filters.hasRoom}
            onChange={(hasRoom) => setFilters({ ...filters, hasRoom })}
            label="Has room"
          />
        )}

        <nav aria-label="Sections" className="order-3 -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 no-scrollbar xl:order-none xl:mx-0 xl:w-auto xl:px-0">
          <ul className="flex gap-2 py-1">
            {TABS.map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setTab(id)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-[2.5px] px-3 py-1.5 font-bold whitespace-nowrap ${
                      active
                        ? "border-line bg-sun text-line shadow-hard"
                        : "border-transparent text-cream hover:border-plum-2 hover:bg-plum"
                    }`}
                  >
                    <Icon size={20} weight={active ? "fill" : "duotone"} aria-hidden />
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {showTools && (
          <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto sm:gap-3">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border-[2.5px] border-line bg-plum px-3 py-1.5 focus-within:outline-3 focus-within:outline-sun sm:flex-none">
              <MagnifyingGlassIcon size={18} weight="bold" className="text-haze" aria-hidden />
              <span className="sr-only">Search</span>
              <input
                type="search"
                value={filters.query}
                onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                placeholder="Search tacos, chess, poetry"
                className="w-full min-w-0 bg-transparent outline-none placeholder:text-haze/70 sm:w-52"
              />
            </label>
            <label className="flex items-center gap-1.5 rounded-xl border-[2.5px] border-line bg-plum px-2 py-1.5 focus-within:outline-3 focus-within:outline-sun">
              <MapPinIcon size={18} weight="bold" className="text-haze" aria-hidden />
              <span className="sr-only">Neighborhood</span>
              <select
                value={filters.hood}
                onChange={(e) => setFilters({ ...filters, hood: e.target.value })}
                className="max-w-32 bg-plum outline-none sm:max-w-none"
              >
                <option value="">All of Chicago</option>
                {NEIGHBORHOODS.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Toggle
              className="hidden sm:inline-flex"
              on={filters.hasRoom}
              onChange={(hasRoom) => setFilters({ ...filters, hasRoom })}
              label="Has room"
            />
          </div>
        )}
      </div>
    </header>
  );
}
