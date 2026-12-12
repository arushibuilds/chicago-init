"use client";

import { useSyncExternalStore } from "react";
import { makeSeed } from "./seed";
import type { Business, EventItem } from "./types";

/**
 * Client-side demo store.
 * Places and events come from the shared seed for now. Phase 3 of the build plan
 * swaps this for Supabase so owner changes in the Portal show up here live.
 * Saved places and attribute feedback stay on the device (no account needed).
 */

// ---------- Places and events ----------

let data: { businesses: Business[]; events: EventItem[] } | null = null;
const noop = () => () => {};

function getData() {
  if (!data) data = makeSeed(Date.now());
  return data;
}

/** Null during server render, the demo data on the client. */
export function useData() {
  return useSyncExternalStore(noop, getData, () => null);
}

// ---------- Small localStorage-backed stores ----------

function localStore<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let cache: T | undefined;

  const read = (): T => {
    if (cache === undefined) {
      try {
        const raw = localStorage.getItem(key);
        cache = raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        cache = fallback;
      }
    }
    return cache;
  };

  const write = (next: T) => {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Private mode or full storage: keep the in-memory value.
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return;
      cache = undefined;
      cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const use = () => useSyncExternalStore(subscribe, read, () => fallback);
  return { use, read, write };
}

const savedStore = localStore<string[]>("chi-init-resident:saved", []);

export const useSaved = savedStore.use;

export function toggleSaved(id: string) {
  const cur = savedStore.read();
  savedStore.write(cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur]);
}

/** "right" = resident confirmed the attributes, "wrong" = reported a problem. */
export type Feedback = { kind: "right" | "wrong"; at: number; note?: string };
const feedbackStore = localStore<Record<string, Feedback>>("chi-init-resident:feedback", {});

export const useFeedback = feedbackStore.use;

export function giveFeedback(id: string, fb: Feedback) {
  // TODO(backend): send to the attribute_reports table so the owner sees it in the Portal.
  feedbackStore.write({ ...feedbackStore.read(), [id]: fb });
}

// ---------- Hash routing ----------

export type TabId = "home" | "explore" | "events" | "saved";
export type Route = { tab: TabId; placeId: string | null };

const TABS: TabId[] = ["home", "explore", "events", "saved"];

function readRoute(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  if (h.startsWith("place/")) return { tab: "explore", placeId: decodeURIComponent(h.slice(6)) };
  const tab = TABS.includes(h as TabId) ? (h as TabId) : "home";
  return { tab, placeId: null };
}

let routeCache: Route | null = null;
let routeKey = "";

function getRoute(): Route {
  const key = window.location.hash;
  if (!routeCache || key !== routeKey) {
    routeKey = key;
    routeCache = readRoute();
  }
  return routeCache;
}

const SERVER_ROUTE: Route = { tab: "home", placeId: null };

function subscribeRoute(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function useRoute() {
  return useSyncExternalStore(subscribeRoute, getRoute, () => SERVER_ROUTE);
}

export function go(tab: TabId) {
  window.location.hash = `/${tab}`;
  window.scrollTo({ top: 0 });
}

export function openPlace(id: string) {
  window.location.hash = `/place/${encodeURIComponent(id)}`;
  window.scrollTo({ top: 0 });
}

export function closePlace() {
  // Go back if we came from inside the app, otherwise land on Explore.
  if (window.history.length > 1) window.history.back();
  else go("explore");
}
