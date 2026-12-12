"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { makeSeed } from "./seed";
import type { Business, CardSize, EventItem, SeatStatus, Special } from "./types";

/**
 * Demo store.
 * State lives in localStorage and syncs across open tabs, so an owner tab
 * and a resident tab update each other live.
 * Swap this for Supabase (Postgres + Realtime) when the backend is ready.
 */

const KEY = "chi-init:v1";

interface State {
  businesses: Business[];
  events: EventItem[];
  sizes: Record<string, CardSize>;
  ownerId: string | null;
}

interface Store extends State {
  ready: boolean;
  cycleSeat: (id: string) => void;
  setSeat: (id: string, status: SeatStatus) => void;
  goFlash: (id: string, text: string, minutes: number) => void;
  endFlash: (id: string) => void;
  addSpecial: (id: string, s: Omit<Special, "id">) => void;
  removeSpecial: (id: string, specialId: string) => void;
  addEvent: (e: Omit<EventItem, "id">) => void;
  removeEvent: (eventId: string) => void;
  updateBusiness: (id: string, patch: Partial<Business>) => void;
  createBusiness: (b: Business) => void;
  claimBusiness: (id: string) => void;
  signOut: () => void;
  setSize: (key: string, size: CardSize) => void;
  resetDemo: () => void;
}

const Ctx = createContext<Store | null>(null);

const NEXT_SEAT: Record<SeatStatus, SeatStatus> = {
  open: "filling",
  filling: "full",
  full: "open",
  off: "open",
};

const uid = () => Math.random().toString(36).slice(2, 9);

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    // Corrupt or blocked storage falls through to fresh demo data.
  }
  return { ...makeSeed(Date.now()), sizes: {}, ownerId: null };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const skipSave = useRef(false);

  useEffect(() => {
    // Read storage after mount so server and client markup match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(load());
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      skipSave.current = true;
      setState(JSON.parse(e.newValue) as State);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!state) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const update = useCallback((fn: (s: State) => State) => {
    setState((s) => (s ? fn(s) : s));
  }, []);

  const patchBiz = useCallback(
    (id: string, fn: (b: Business) => Business) =>
      update((s) => ({ ...s, businesses: s.businesses.map((b) => (b.id === id ? fn(b) : b)) })),
    [update],
  );

  const store = useMemo<Store>(() => {
    const base: State = state ?? { businesses: [], events: [], sizes: {}, ownerId: null };
    return {
      ...base,
      ready: state !== null,
      cycleSeat: (id) =>
        patchBiz(id, (b) => ({ ...b, seats: { status: NEXT_SEAT[b.seats.status], updatedAt: Date.now() } })),
      setSeat: (id, status) => patchBiz(id, (b) => ({ ...b, seats: { status, updatedAt: Date.now() } })),
      goFlash: (id, text, minutes) =>
        patchBiz(id, (b) => ({ ...b, flash: { text, endsAt: Date.now() + minutes * 60 * 1000 } })),
      endFlash: (id) => patchBiz(id, (b) => ({ ...b, flash: undefined })),
      addSpecial: (id, sp) => patchBiz(id, (b) => ({ ...b, specials: [...b.specials, { ...sp, id: uid() }] })),
      removeSpecial: (id, specialId) =>
        patchBiz(id, (b) => ({ ...b, specials: b.specials.filter((x) => x.id !== specialId) })),
      addEvent: (e) => update((s) => ({ ...s, events: [...s.events, { ...e, id: uid() }] })),
      removeEvent: (eventId) => update((s) => ({ ...s, events: s.events.filter((e) => e.id !== eventId) })),
      updateBusiness: (id, patch) => patchBiz(id, (b) => ({ ...b, ...patch })),
      createBusiness: (b) => update((s) => ({ ...s, businesses: [b, ...s.businesses], ownerId: b.id })),
      claimBusiness: (id) =>
        update((s) => ({
          ...s,
          ownerId: id,
          businesses: s.businesses.map((b) => (b.id === id ? { ...b, claimed: true } : b)),
        })),
      signOut: () => update((s) => ({ ...s, ownerId: null })),
      setSize: (key, size) => update((s) => ({ ...s, sizes: { ...s.sizes, [key]: size } })),
      resetDemo: () => setState({ ...makeSeed(Date.now()), sizes: {}, ownerId: null }),
    };
  }, [state, patchBiz, update]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
