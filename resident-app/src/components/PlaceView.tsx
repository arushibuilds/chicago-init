"use client";

import {
  ArrowLeftIcon,
  CalendarStarIcon,
  CheckCircleIcon,
  ClockIcon,
  CoinsIcon,
  HourglassIcon,
  LightningIcon,
  MapPinIcon,
  NavigationArrowIcon,
  ShareNetworkIcon,
  SpeakerHighIcon,
  UsersThreeIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { useState, type CSSProperties } from "react";
import { CATEGORY, COST_TEXT, INTENT, LINGER_TEXT, NOISE_TEXT } from "@/lib/categories";
import { closePlace, giveFeedback, useFeedback } from "@/lib/store";
import { eventStart, fmtAgo, fmtDay, fmtDays, fmtTime, isEventLive, isEventPast, isFlashLive, isSpecialLive, seatView } from "@/lib/time";
import type { AttributeSource, Business, EventItem } from "@/lib/types";
import { CategoryBadge, Countdown, Pill, SeatMeter, Tags, mapsUrl } from "./bits";
import { SaveButton } from "./PlaceCard";

const SOURCE_TEXT: Record<AttributeSource, string> = {
  owner: "the owner",
  admin: "the Chi-init team",
  resident: "a neighbor",
};

function ShareButton({ b }: { b: Business }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${location.origin}${location.pathname}#/place/${b.id}`;
    try {
      if (navigator.share) await navigator.share({ title: b.name, text: b.blurb, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // Share sheet closed. Nothing to do.
    }
  };
  return (
    <button type="button" onClick={share} className="press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-plum-2 px-3 font-bold">
      <ShareNetworkIcon size={20} weight="bold" aria-hidden />
      {copied ? "Copied" : "Share"}
    </button>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-ink p-3">
      <span className="mt-0.5 text-haze" aria-hidden>
        {icon}
      </span>
      <div>
        <dt className="text-sm text-haze">{label}</dt>
        <dd className="font-bold">{value}</dd>
      </div>
    </div>
  );
}

function StillRight({ b, now }: { b: Business; now: number }) {
  const fb = useFeedback()[b.id];
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState("");

  if (fb) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-ink p-3 font-bold" role="status">
        <CheckCircleIcon size={20} weight="fill" className="text-mint" aria-hidden />
        {fb.kind === "right" ? "Thanks for confirming." : "Thanks. We'll check it and let the owner know."}
      </p>
    );
  }

  return (
    <div className="rounded-xl bg-ink p-3">
      <p className="text-sm text-haze">
        Last checked by {SOURCE_TEXT[b.space.source]} {fmtAgo(now - b.space.verifiedAt)}.
      </p>
      {reporting ? (
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            giveFeedback(b.id, { kind: "wrong", at: Date.now(), note: note.trim() || undefined });
          }}
        >
          <label htmlFor="report-note" className="font-bold">
            What&apos;s changed?
          </label>
          <textarea
            id="report-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="For example: Wi-Fi is gone, or it closes at 6 now"
            className="rounded-xl border-[2.5px] border-line bg-plum p-3 placeholder:text-haze"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setReporting(false)} className="press min-h-11 flex-1 rounded-xl bg-plum-2 font-bold">
              Cancel
            </button>
            <button type="submit" className="press min-h-11 flex-1 rounded-xl bg-tomato font-bold text-line">
              Send report
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="font-bold">Is this still right?</span>
          <button
            type="button"
            onClick={() => giveFeedback(b.id, { kind: "right", at: Date.now() })}
            className="press min-h-11 rounded-xl bg-mint px-3 font-bold text-line"
          >
            Yes
          </button>
          <button type="button" onClick={() => setReporting(true)} className="press inline-flex min-h-11 items-center gap-1 rounded-xl bg-plum-2 px-3 font-bold">
            <WarningIcon size={18} weight="bold" aria-hidden />
            Something&apos;s off
          </button>
        </div>
      )}
    </div>
  );
}

export function PlaceView({ b, events, now }: { b: Business; events: EventItem[]; now: number }) {
  const cat = CATEGORY[b.category];
  const flash = isFlashLive(b, now) ? b.flash! : null;
  const upcoming = events
    .filter((e) => e.businessId === b.id && !isEventPast(e, now))
    .sort((a, z) => eventStart(a) - eventStart(z));

  return (
    <article className="flex flex-col gap-6" style={{ "--accent": cat.color } as CSSProperties}>
      <button type="button" onClick={closePlace} className="press inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl bg-plum-2 px-3 font-bold">
        <ArrowLeftIcon size={18} weight="bold" aria-hidden />
        Back
      </button>

      <header className={`sticker flex flex-col gap-4 rounded-[2rem] p-5 ${flash ? "flashing" : ""}`}>
        <div className="flex items-start gap-3">
          <CategoryBadge category={b.category} size={56} />
          <div className="min-w-0">
            <h1 className="font-display text-3xl leading-tight font-extrabold">{b.name}</h1>
            <p className="text-haze">
              {b.neighborhood} · {cat.label}
              {b.since ? <span className="ml-2 font-bold text-sun">Since {b.since}</span> : null}
            </p>
          </div>
        </div>
        <p className="text-cream/90">{b.blurb}</p>
        <SeatMeter view={seatView(b, now)} noun={cat.seatNoun} updatedAgo={now - b.seats.updatedAt} big />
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
        <p className="flex flex-wrap gap-1.5">
          {b.space.goodFor.map((i) => (
            <Pill key={i} color={INTENT[i].color}>
              Good to {INTENT[i].label.toLowerCase()}
            </Pill>
          ))}
        </p>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <a
          href={mapsUrl(b.name, b.address)}
          target="_blank"
          rel="noreferrer"
          className="press col-span-2 inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-sun font-bold text-line"
        >
          <NavigationArrowIcon size={20} weight="bold" aria-hidden />
          Directions
        </a>
        <SaveButton id={b.id} name={b.name} label />
        <div className="col-span-3 grid">
          <ShareButton b={b} />
        </div>
      </div>

      <section aria-labelledby="like" className="flex flex-col gap-3">
        <h2 id="like" className="font-display text-2xl font-extrabold">
          What it&apos;s like
        </h2>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Fact icon={<SpeakerHighIcon size={20} weight="bold" />} label="Noise" value={NOISE_TEXT[b.space.noise]} />
          <Fact icon={<CoinsIcon size={20} weight="bold" />} label="Cost to stay" value={COST_TEXT[b.space.costToStay]} />
          <Fact icon={<HourglassIcon size={20} weight="bold" />} label="Staying a while" value={LINGER_TEXT[b.space.lingering]} />
          <Fact
            icon={<UsersThreeIcon size={20} weight="bold" />}
            label="Groups"
            value={b.space.groupFriendly ? "Fits 4 or more" : "Best for 1 or 2"}
          />
        </dl>
        <Tags tags={b.tags} showText />
        <StillRight b={b} now={now} />
      </section>

      {b.specials.length > 0 && (
        <section aria-labelledby="specials" className="flex flex-col gap-3">
          <h2 id="specials" className="font-display text-2xl font-extrabold">
            Specials
          </h2>
          {b.specials.map((s) => (
            <div key={s.id} className="rounded-xl bg-plum p-3">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{s.title}</span>
                {isSpecialLive(s, now) && (
                  <Pill color={cat.color} solid>
                    On now
                  </Pill>
                )}
              </p>
              <p className="text-cream/90">{s.deal}</p>
              <p className="text-sm text-haze">
                {fmtDays(s.days)}, {fmtTime(s.start)} to {fmtTime(s.end)}
              </p>
            </div>
          ))}
        </section>
      )}

      {upcoming.length > 0 && (
        <section aria-labelledby="events" className="flex flex-col gap-3">
          <h2 id="events" className="font-display text-2xl font-extrabold">
            Coming up here
          </h2>
          {upcoming.map((e) => (
            <p key={e.id} className="flex items-start gap-2 rounded-xl bg-plum p-3">
              <CalendarStarIcon size={20} weight="duotone" className="mt-0.5 shrink-0 text-sky" aria-hidden />
              <span>
                <span className="font-bold">{e.title}</span>
                <span className="block text-sm text-haze">
                  {isEventLive(e, now) ? "Happening now" : fmtDay(e.date, now)}, {fmtTime(e.start)} to {fmtTime(e.end)} · {e.price} ·
                  Hosted by {e.host}
                </span>
              </span>
            </p>
          ))}
        </section>
      )}

      <section aria-labelledby="story" className="flex flex-col gap-3">
        <h2 id="story" className="font-display text-2xl font-extrabold">
          The story
        </h2>
        <p className="text-cream/90">{b.story}</p>
        <ol className="flex flex-col gap-1 border-l-[3px] border-plum-2 pl-4">
          {b.milestones.map((m) => (
            <li key={m.year}>
              <span className="font-bold text-sun">{m.year}</span> {m.text}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="visit" className="flex flex-col gap-2 pb-4">
        <h2 id="visit" className="font-display text-2xl font-extrabold">
          Visit
        </h2>
        <p className="flex items-center gap-2">
          <MapPinIcon size={20} weight="bold" className="text-haze" aria-hidden />
          {b.address}, Chicago
        </p>
        <p className="flex items-center gap-2">
          <ClockIcon size={20} weight="bold" className="text-haze" aria-hidden />
          Open {b.hours}
        </p>
        {!b.claimed && (
          <p className="mt-2 text-sm text-haze">This profile hasn&apos;t been claimed by its owner yet.</p>
        )}
      </section>
    </article>
  );
}
