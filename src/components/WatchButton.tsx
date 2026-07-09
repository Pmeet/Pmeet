"use client";

import { useEffect, useState } from "react";
import type { AssetKind } from "@/lib/types";
import { isWatched, onWatchlistChange, toggleWatch } from "@/lib/watchlist";

export default function WatchButton({
  kind,
  id,
  title,
  subtitle,
  compact = false,
}: {
  kind: AssetKind;
  id: string;
  title: string;
  subtitle: string;
  compact?: boolean;
}) {
  const [watched, setWatched] = useState(false);

  useEffect(() => {
    setWatched(isWatched(kind, id));
    return onWatchlistChange(() => setWatched(isWatched(kind, id)));
  }, [kind, id]);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWatched(toggleWatch({ kind, id, title, subtitle }));
  };

  if (compact) {
    return (
      <button
        onClick={onClick}
        aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}
        title={watched ? "Remove from watchlist" : "Add to watchlist"}
        className={`rounded p-1 text-lg leading-none ${
          watched ? "text-amber-500" : "text-zinc-300 hover:text-amber-400 dark:text-zinc-600"
        }`}
      >
        ★
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
        watched
          ? "border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
          : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
      }`}
    >
      {watched ? "★ Watching" : "☆ Watch"}
    </button>
  );
}
