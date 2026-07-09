"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getWatchlist, onWatchlistChange, removeWatch, type WatchItem } from "@/lib/watchlist";

export default function WatchlistClient() {
  const [items, setItems] = useState<WatchItem[] | null>(null);

  useEffect(() => {
    setItems(getWatchlist());
    return onWatchlistChange(() => setItems(getWatchlist()));
  }, []);

  if (items === null) return <p className="text-sm text-zinc-500">Loading…</p>;

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
        <p className="mb-2 font-medium">Your watchlist is empty</p>
        <p className="mb-4 text-sm text-zinc-500">
          Tap the ★ next to any stock or fund to track it here. Your list is stored on this
          device.
        </p>
        <div className="flex justify-center gap-3 text-sm">
          <Link href="/stocks" className="rounded-md bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700">
            Browse stocks
          </Link>
          <Link href="/funds" className="rounded-md border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700">
            Browse funds
          </Link>
        </div>
      </div>
    );
  }

  const compareIds = items.slice(0, 5).map((w) => `${w.kind}:${w.id}`).join(",");

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-zinc-500">{items.length} saved</p>
        {items.length >= 2 && (
          <Link
            href={`/compare?ids=${compareIds}`}
            className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Compare {Math.min(items.length, 5)} saved →
          </Link>
        )}
      </div>
      <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {items.map((w) => (
          <li key={`${w.kind}:${w.id}`} className="flex items-center gap-3 px-4 py-3">
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                w.kind === "stock"
                  ? "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                  : "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
              }`}
            >
              {w.kind}
            </span>
            <Link
              href={w.kind === "stock" ? `/stock/${w.id}` : `/fund/${w.id}`}
              className="min-w-0 flex-1"
            >
              <span className="block truncate text-sm font-medium">{w.title}</span>
              <span className="block truncate text-xs text-zinc-500">{w.subtitle}</span>
            </Link>
            <button
              disabled
              title="Price and NAV alerts are coming in phase 2"
              className="hidden shrink-0 cursor-not-allowed rounded-md border border-zinc-200 px-2.5 py-1 text-xs text-zinc-400 sm:block dark:border-zinc-800"
            >
              🔔 Alert (soon)
            </button>
            <button
              onClick={() => removeWatch(w.kind, w.id)}
              className="shrink-0 text-sm text-zinc-400 hover:text-rose-600"
              aria-label={`Remove ${w.title}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-500">
        Alerts are a phase-2 feature — the data model already reserves a per-item alert slot.
      </p>
    </div>
  );
}
