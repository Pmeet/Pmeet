"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isMarketOpen } from "@/lib/market";

/**
 * Re-renders the current server component tree on an interval while the
 * market is open and the tab is visible, so server-rendered prices stay
 * current without a manual reload. Renders nothing.
 */
export default function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && isMarketOpen()) {
        router.refresh();
      }
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [seconds, router]);

  return null;
}
