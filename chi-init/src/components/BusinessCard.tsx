"use client";

import { CalendarStarIcon, LightningIcon, NavigationArrowIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { CATEGORY } from "@/lib/categories";
import {
  fmtDay,
  fmtTime,
  isEventLive,
  isEventPast,
  isFlashLive,
  isSpecialLive,
  seatView,
  eventStart,
} from "@/lib/time";
import type { Business, CardSize, EventItem } from "@/lib/types";
import { Card } from "./Card";
import { CategoryBadge, Countdown, Pill, SeatMeter, Tags } from "./bits";

export function mapsUrl(b: Business) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name} ${b.address} Chicago`)}`;
}

export function ShareButton({ b }: { b: Business }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = `${location.origin}/?b=${b.id}`;
    try {
      if (navigator.share) await navigator.share({ title: b.name, text: b.blurb, url });
      else {
        await navigator.clipboard.writeText(url);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }
    } catch {
      // The person closed the share sheet. Nothing to do.
    }
  };
  return (
    <button type="button" onClick={share} className="press inline-flex items-center gap-1.5 rounded-xl bg-plum-2 px-3 py-1.5 font-bold">
      <ShareNetworkIcon size={18} weight="bold" aria-hidden />
      {done ? "Link copied" : "Share"}
    </button>
  );
}

export function BusinessHeader({ b, size }: { b: Business; size: CardSize }) {
  return (
    <header className="flex items-start gap-3 pr-8">
      <CategoryBadge category={b.category} size={size === "s" ? 40 : 48} />
      <div className="min-w-0">
        <h3 className={`font-display leading-tight font-extrabold ${size === "s" ? "text-xl" : "text-2xl"}`}>{b.name}</h3>
        <p className="text-sm text-haze">
          {b.neighborhood}
          {b.since ? <span className="ml-2 font-bold text-sun">Since {b.since}</span> : null}
        </p>
      </div>
    </header>
  );
}

export function BusinessCard({
  b,
  events,
  now,
  sizeKey,
  defaultSize = "s",
}: {
  b: Business;
  events: EventItem[];
  now: number;
  sizeKey?: string;
  defaultSize?: CardSize;
}) {
  const cat = CATEGORY[b.category];
  const flash = isFlashLive(b, now) ? b.flash! : null;
  const liveSpecials = b.specials.filter((s) => isSpecialLive(s, now));
  const nextEvent = events
    .filter((e) => e.businessId === b.id && !isEventPast(e, now))
    .sort((a, z) => eventStart(a) - eventStart(z))[0];

  return (
    <Card sizeKey={sizeKey ?? `biz:${b.id}`} defaultSize={defaultSize} accent={cat.color} flashing={!!flash} label={b.name}>
      {(size) => (
        <div className={`flex flex-1 flex-col gap-4 ${size === "l" ? "md:grid md:grid-cols-2 md:gap-6" : ""}`}>
          <div className="flex flex-col gap-4">
            <BusinessHeader b={b} size={size} />

            {flash && (
              <div className="rounded-xl border-2 border-line p-3 text-line" style={{ background: cat.color }}>
                <p className="flex items-center justify-between gap-2 text-sm font-bold">
                  <span className="inline-flex items-center gap-1">
                    <LightningIcon size={16} weight="fill" aria-hidden />
                    Flash offer
                  </span>
                  <Countdown ms={flash.endsAt - now} />
                </p>
                <p className="mt-1 font-display text-lg leading-snug font-bold">{flash.text}</p>
              </div>
            )}

            <SeatMeter view={seatView(b, now)} noun={cat.seatNoun} updatedAgo={now - b.seats.updatedAt} />

            {liveSpecials.map((s) => (
              <div key={s.id} className="flex flex-wrap items-baseline gap-2">
                <Pill color={cat.color}>Live now</Pill>
                <span className="font-bold">{s.title}:</span>
                <span className="text-haze">{s.deal}</span>
                {size !== "s" && <span className="text-sm text-haze">until {fmtTime(s.end)}</span>}
              </div>
            ))}

            {nextEvent && size !== "s" && (
              <p className="flex items-start gap-2">
                <CalendarStarIcon size={20} weight="duotone" className="mt-0.5 shrink-0 text-sky" aria-hidden />
                <span>
                  <span className="font-bold">{nextEvent.title}</span>
                  <span className="block text-sm text-haze">
                    {isEventLive(nextEvent, now) ? "Happening now" : fmtDay(nextEvent.date, now)}, {fmtTime(nextEvent.start)} to{" "}
                    {fmtTime(nextEvent.end)}. Hosted by {nextEvent.host}.
                  </span>
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4">
            {size !== "s" && <p className="max-w-prose text-cream/90">{size === "l" ? b.story : b.blurb}</p>}
            <Tags tags={b.tags} showText={size === "l"} />
            {size === "l" && <p className="text-sm text-haze">{b.address}. Open {b.hours}.</p>}
            <div className="mt-auto flex flex-wrap gap-2 pt-1">
              <a
                href={mapsUrl(b)}
                target="_blank"
                rel="noreferrer"
                className="press inline-flex items-center gap-1.5 rounded-xl bg-sun px-3 py-1.5 font-bold text-line"
              >
                <NavigationArrowIcon size={18} weight="bold" aria-hidden />
                Directions
              </a>
              <ShareButton b={b} />
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
