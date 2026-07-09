"use client";

import type { AssetKind } from "./types";

/**
 * Watchlist persisted in localStorage for the MVP. The shape is deliberately
 * server-friendly (kind + id) so a future account-backed watchlist API can
 * import it as-is. Alerts are a placeholder field for phase 2.
 */

export interface WatchItem {
  kind: AssetKind;
  id: string; // stock symbol or fund scheme code
  title: string;
  subtitle: string;
  addedAt: string;
  /** Phase-2 placeholder: e.g. { type: "price-below", value: 100 }. */
  alert: null | { type: string; value: number };
}

const KEY = "paisa-radar-watchlist";
const EVENT = "watchlist-changed";

export function getWatchlist(): WatchItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as WatchItem[]) : [];
  } catch {
    return [];
  }
}

function save(items: WatchItem[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function isWatched(kind: AssetKind, id: string): boolean {
  return getWatchlist().some((w) => w.kind === kind && w.id === id);
}

export function toggleWatch(item: Omit<WatchItem, "addedAt" | "alert">): boolean {
  const items = getWatchlist();
  const idx = items.findIndex((w) => w.kind === item.kind && w.id === item.id);
  if (idx >= 0) {
    items.splice(idx, 1);
    save(items);
    return false;
  }
  items.unshift({ ...item, addedAt: new Date().toISOString(), alert: null });
  save(items);
  return true;
}

export function removeWatch(kind: AssetKind, id: string): void {
  save(getWatchlist().filter((w) => !(w.kind === kind && w.id === id)));
}

/** Subscribe to watchlist changes (same-tab custom event + cross-tab storage). */
export function onWatchlistChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
