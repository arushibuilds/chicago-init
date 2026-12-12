"use client";

import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon } from "@phosphor-icons/react";
import type { CSSProperties, ReactNode } from "react";
import { useStore } from "@/lib/store";
import type { CardSize } from "@/lib/types";

/** Column spans per size. The grid itself sets 1 to 4 columns by screen width. */
const SPAN: Record<CardSize, string> = {
  s: "",
  m: "sm:col-span-2",
  l: "sm:col-span-2 lg:col-span-3",
};

/** Bigger cards get rounder corners so hierarchy reads at a glance. */
const RADIUS: Record<CardSize, string> = {
  s: "rounded-2xl",
  m: "rounded-3xl",
  l: "rounded-[2rem]",
};

const NEXT: Record<CardSize, CardSize> = { s: "m", m: "l", l: "s" };
const NAME: Record<CardSize, string> = { s: "small", m: "medium", l: "large" };

export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-flow-row-dense grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {children}
    </div>
  );
}

export function Card({
  sizeKey,
  defaultSize = "s",
  accent,
  flashing = false,
  label,
  children,
}: {
  /** Stable key so each card remembers its size. */
  sizeKey: string;
  defaultSize?: CardSize;
  accent: string;
  flashing?: boolean;
  /** Accessible name for the card and its resize button. */
  label: string;
  children: (size: CardSize) => ReactNode;
}) {
  const { sizes, setSize } = useStore();
  const size = sizes[sizeKey] ?? defaultSize;
  const Grow = size === "l" ? ArrowsInSimpleIcon : ArrowsOutSimpleIcon;

  return (
    <article
      aria-label={label}
      style={{ "--accent": accent } as CSSProperties}
      className={`sticker relative flex min-w-0 flex-col p-5 ${SPAN[size]} ${RADIUS[size]} ${flashing ? "flashing" : ""}`}
    >
      <button
        type="button"
        onClick={() => setSize(sizeKey, NEXT[size])}
        aria-label={`${label} card is ${NAME[size]}. Make it ${NAME[NEXT[size]]}`}
        title={`Make ${NAME[NEXT[size]]}`}
        className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-haze hover:bg-plum-2 hover:text-cream"
      >
        <Grow size={18} weight="bold" />
      </button>
      {children(size)}
    </article>
  );
}
