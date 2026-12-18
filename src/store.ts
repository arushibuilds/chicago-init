import { useEffect, useState, useSyncExternalStore } from "react";
import { initialState } from "./data/initial";
import { mergeExpansionBusinesses } from "./data/merge-expansion";
import { chicagoClock, toMinutes } from "./time";
import type { Business, State } from "./types";

/**
 * Prototype store: seeded from Tavily research, changes saved in this browser (localStorage).
 * Swap for a shared database (Supabase) when real accounts arrive.
 */
const KEY = "chi-init:v1";
const VERSION = 1;

let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as State;
      if (saved.version === VERSION) return removeExpired(mergeExpansionBusinesses(saved, initialState()), new Date());
    }
  } catch {
    // corrupted or unavailable storage: start fresh
  }
  return removeExpired(initialState(), new Date());
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked: keep working in memory
  }
}

export function setState(update: (s: State) => State) {
  state = update(state);
  save();
  listeners.forEach((l) => l());
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  state = removeExpired(initialState(), new Date());
  listeners.forEach((l) => l());
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/** System rule: an expired promotion is removed, not just hidden. */
export function removeExpired(s: State, now: Date): State {
  const deals = s.deals.filter((d) => new Date(d.endsAt) > now);
  return deals.length === s.deals.length ? s : { ...s, deals };
}

/** Ticking clock. Also purges expired promotions on every tick, so they disappear within a second. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => {
      const t = new Date();
      setNow(t);
      if (state.deals.some((d) => new Date(d.endsAt) <= t)) setState((s) => removeExpired(s, t));
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

export function happyHourNow(b: Business, now: Date) {
  const { day, minutes } = chicagoClock(now);
  return b.happyHours.find((h) => h.days.includes(day) && minutes >= toMinutes(h.start) && minutes < toMinutes(h.end)) ?? null;
}

export const STALE_SEATS_MIN = 120;

export type SeatStatus = { label: string; tone: "green" | "amber" | "red" | "gray" };

export function seatStatus(b: Business, now: Date): SeatStatus {
  if (b.openSeats === null || b.maxOccupancy === null || !b.seatsUpdatedAt) return { label: "No live seats yet", tone: "gray" };
  if ((now.getTime() - new Date(b.seatsUpdatedAt).getTime()) / 60000 > STALE_SEATS_MIN) return { label: "Seat count out of date", tone: "gray" };
  if (b.openSeats <= 0) return { label: "Full", tone: "red" };
  if (b.openSeats / b.maxOccupancy < 0.25) return { label: "Filling up", tone: "amber" };
  return { label: "Seats open", tone: "green" };
}
