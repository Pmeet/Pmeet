"use client";

import { useEffect, useState } from "react";
import { isMarketOpen } from "@/lib/market";

/**
 * Shows whether NSE is currently in its trading session and how fresh the
 * quotes are. Client-side market check ignores exchange holidays (the server
 * still skips refreshes on configured holidays — data age tells the truth).
 */
export default function LiveIndicator({ lastUpdated }: { lastUpdated: string | null }) {
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setOpen(isMarketOpen());
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, []);

  if (open === null) return null; // avoid SSR/client clock mismatch flash

  const updatedText = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
      {open ? (
        <>
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live
          {updatedText && <span>· updated {updatedText} IST</span>}
        </>
      ) : (
        <>
          <span className="inline-flex h-2 w-2 rounded-full bg-zinc-400" />
          Market closed
          {updatedText && <span>· as of {updatedText} IST</span>}
        </>
      )}
    </span>
  );
}
