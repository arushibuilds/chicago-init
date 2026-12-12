"use client";

import {
  BabyIcon,
  MoonIcon,
  PawPrintIcon,
  PlugIcon,
  SpeakerSimpleSlashIcon,
  SunIcon,
  TagIcon as TagGlyph,
  WheelchairIcon,
  WifiHighIcon,
  type Icon,
} from "@phosphor-icons/react";
import { CATEGORY } from "@/lib/categories";
import { fmtAgo, fmtCountdown, type SeatView } from "@/lib/time";
import type { CategoryId } from "@/lib/types";

/** Category icon in a round ink-outlined sticker (same as the Portal). */
export function CategoryBadge({ category, size = 44 }: { category: CategoryId; size?: number }) {
  const c = CATEGORY[category];
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full border-[2.5px] border-line text-line shadow-hard-sm"
      style={{ background: c.color, width: size, height: size }}
      aria-hidden
    >
      <c.Icon size={size * 0.55} weight="duotone" />
    </span>
  );
}

const SEAT_TEXT: Record<SeatView, string> = {
  open: "Open",
  filling: "Filling up",
  full: "Full",
  stale: "Not updated",
  off: "Not tracked",
};

export const SEAT_COLOR: Record<SeatView, string> = {
  open: "#3ddc97",
  filling: "#ffd23f",
  full: "#ff6b4a",
  stale: "#b9b3cc",
  off: "#b9b3cc",
};

/** Seat dot and label, set live by the owner in the Portal. */
export function SeatMeter({
  view,
  noun,
  updatedAgo,
  big = false,
}: {
  view: SeatView;
  noun: string;
  updatedAgo?: number;
  big?: boolean;
}) {
  if (view === "off") return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span
        className={`inline-block rounded-full border-2 border-line ${big ? "size-5" : "size-3.5"} ${view === "stale" ? "opacity-60" : ""}`}
        style={{ background: SEAT_COLOR[view] }}
        aria-hidden
      />
      <span className={big ? "font-display text-2xl font-bold" : "font-bold"}>
        {noun}: {SEAT_TEXT[view]}
      </span>
      {updatedAgo !== undefined && view !== "stale" && (
        <span className="text-sm text-haze">updated {fmtAgo(updatedAgo)}</span>
      )}
    </div>
  );
}

export function Countdown({ ms }: { ms: number }) {
  return (
    <span className="font-display tabular-nums" aria-label={`${fmtCountdown(ms)} left`}>
      {fmtCountdown(ms)}
    </span>
  );
}

export function Pill({
  children,
  color = "#ffd23f",
  solid = false,
}: {
  children: React.ReactNode;
  color?: string;
  solid?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border-2 border-line px-2.5 py-0.5 text-sm font-bold"
      style={solid ? { background: color, color: "#0b0a12" } : { color, background: "#14121f" }}
    >
      {children}
    </span>
  );
}

const TAG_ICON: Record<string, Icon> = {
  "Wi-Fi": WifiHighIcon,
  Outlets: PlugIcon,
  Quiet: SpeakerSimpleSlashIcon,
  "Kid-friendly": BabyIcon,
  "Late hours": MoonIcon,
  Accessible: WheelchairIcon,
  "Pet-friendly": PawPrintIcon,
  "Outdoor seating": SunIcon,
};

export function TagIcon({ tag, size = 16 }: { tag: string; size?: number }) {
  const I = TAG_ICON[tag] ?? TagGlyph;
  return <I size={size} weight="bold" aria-hidden />;
}

export function Tags({ tags, showText = false }: { tags: string[]; showText?: boolean }) {
  if (!tags.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Amenities">
      {tags.map((t) => (
        <li key={t} title={t} className="inline-flex items-center gap-1 rounded-lg bg-ink px-2 py-1 text-sm text-haze">
          <TagIcon tag={t} />
          {showText ? t : <span className="sr-only">{t}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Toggle chip used in filters. */
export function Chip({
  on,
  onClick,
  children,
  color = "#ffd23f",
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-bold"
      style={on ? { background: color, color: "#0b0a12" } : { background: "#2a2740" }}
    >
      {children}
    </button>
  );
}

export function mapsUrl(name: string, address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address} Chicago`)}`;
}
