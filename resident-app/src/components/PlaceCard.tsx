"use client";

import { BookmarkSimpleIcon, LightningIcon } from "@phosphor-icons/react";
import type { CSSProperties } from "react";
import { CATEGORY, COST_TEXT, NOISE_TEXT } from "@/lib/categories";
import { openPlace, toggleSaved, useSaved } from "@/lib/store";
import { isFlashLive, isSpecialLive, seatView } from "@/lib/time";
import type { Business } from "@/lib/types";
import { CategoryBadge, Countdown, Pill, SeatMeter, Tags } from "./bits";

export function SaveButton({ id, name, label = false }: { id: string; name: string; label?: boolean }) {
  const saved = useSaved().includes(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggleSaved(id);
      }}
      aria-pressed={saved}
      aria-label={label ? undefined : saved ? `Remove ${name} from saved` : `Save ${name}`}
      className={`press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-3 font-bold ${saved ? "bg-bubble text-line" : "bg-plum-2"}`}
    >
      <BookmarkSimpleIcon size={20} weight={saved ? "fill" : "bold"} aria-hidden />
      {label && (saved ? "Saved" : "Save")}
    </button>
  );
}

/** Sticker card for a place in a list. Tapping opens the place page. */
export function PlaceCard({ b, now }: { b: Business; now: number }) {
  const cat = CATEGORY[b.category];
  const flash = isFlashLive(b, now) ? b.flash! : null;
  const live = b.specials.find((s) => isSpecialLive(s, now));

  return (
    <article
      style={{ "--accent": cat.color } as CSSProperties}
      className={`sticker relative flex flex-col gap-3 rounded-2xl p-4 ${flash ? "flashing" : ""}`}
    >
      <header className="flex items-start gap-3">
        <CategoryBadge category={b.category} size={44} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl leading-tight font-extrabold">
            {/* The stretched link makes the whole card tappable while the save button stays separate. */}
            <a
              href={`#/place/${b.id}`}
              onClick={(e) => {
                e.preventDefault();
                openPlace(b.id);
              }}
              className="after:absolute after:inset-0 after:rounded-2xl after:content-['']"
            >
              {b.name}
            </a>
          </h3>
          <p className="text-sm text-haze">
            {b.neighborhood} · {cat.label}
          </p>
        </div>
        <div className="relative z-10">
          <SaveButton id={b.id} name={b.name} />
        </div>
      </header>

      {flash && (
        <p className="flex items-center justify-between gap-2 rounded-xl border-2 border-line px-3 py-2 text-sm font-bold text-line" style={{ background: cat.color }}>
          <span className="inline-flex items-center gap-1">
            <LightningIcon size={16} weight="fill" aria-hidden />
            {flash.text}
          </span>
          <Countdown ms={flash.endsAt - now} />
        </p>
      )}

      <SeatMeter view={seatView(b, now)} noun={cat.seatNoun} updatedAgo={now - b.seats.updatedAt} />

      <p className="flex flex-wrap gap-1.5 text-sm">
        <Pill color="#b9b3cc">{NOISE_TEXT[b.space.noise]}</Pill>
        <Pill color={b.space.costToStay === "free" ? "#3ddc97" : "#b9b3cc"}>{COST_TEXT[b.space.costToStay]}</Pill>
        {live && <Pill color={cat.color}>{live.title} on now</Pill>}
      </p>

      <Tags tags={b.tags} />
    </article>
  );
}
