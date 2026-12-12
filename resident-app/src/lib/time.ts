"use client";

import { useSyncExternalStore } from "react";
import type { Business, EventItem, Special } from "./types";

/** Seat status expires after 60 minutes without an update (same rule as the Portal). */
export const SEAT_TTL_MS = 60 * 60 * 1000;

let current = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/**
 * Current time that ticks once a second on the client.
 * Returns null during server render so server and client HTML match.
 */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      // Snapshot must be stable between ticks, so it is set once and then by the timer.
      if (!current) current = Date.now();
      return current;
    },
    () => null,
  );
}

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export function dateKey(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function at(date: string, hhmm: string) {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi).getTime();
}

export function isSpecialLive(s: Special, now: number) {
  const d = new Date(now);
  const mins = d.getHours() * 60 + d.getMinutes();
  return s.days.includes(d.getDay()) && mins >= toMin(s.start) && mins < toMin(s.end);
}

export type SeatView = "open" | "filling" | "full" | "off" | "stale";

export function seatView(b: Business, now: number): SeatView {
  if (b.seats.status === "off") return "off";
  if (now - b.seats.updatedAt > SEAT_TTL_MS) return "stale";
  return b.seats.status;
}

export const hasRoom = (b: Business, now: number) => {
  const v = seatView(b, now);
  return v === "open" || v === "filling";
};

export function isFlashLive(b: Business, now: number) {
  return !!b.flash && b.flash.endsAt > now;
}

export function eventStart(e: EventItem) {
  return at(e.date, e.start);
}

export function eventEnd(e: EventItem) {
  // An end time before the start time means the event runs past midnight.
  const end = at(e.date, e.end);
  return end <= eventStart(e) ? end + 24 * 60 * 60 * 1000 : end;
}

export const isEventPast = (e: EventItem, now: number) => eventEnd(e) < now;
export const isEventLive = (e: EventItem, now: number) => eventStart(e) <= now && now < eventEnd(e);

export function fmtTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, "0")}${suffix}`;
}

export function fmtDay(date: string, now: number) {
  const today = dateKey(now);
  const tomorrow = dateKey(now + 24 * 60 * 60 * 1000);
  if (date === today) return "Today";
  if (date === tomorrow) return "Tomorrow";
  const [y, mo, d] = date.split("-").map(Number);
  return new Date(y, mo - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function fmtCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function fmtAgo(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 48) return `${h} hr ago`;
  return `${Math.round(h / 24)} days ago`;
}

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function fmtDays(days: number[]) {
  const sorted = [...days].sort();
  if (sorted.length === 7) return "Every day";
  if (sorted.join() === "1,2,3,4,5") return "Weekdays";
  return sorted.map((d) => DAY_NAMES[d]).join(", ");
}
