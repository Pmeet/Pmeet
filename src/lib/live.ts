import { config } from "./config";
import { isMarketLive } from "./market";
import { refreshStocks } from "./refresh";
import { getStocks } from "./store";

/**
 * Traffic-driven live updates: any stock request during market hours checks
 * data age and, if stale, kicks an NSE refresh in the background (callers
 * wrap this in Next's `after()` so the response is never delayed).
 *
 * This deliberately avoids depending on high-frequency crons — Vercel's
 * Hobby plan only allows daily ones. The daily cron remains the floor;
 * user traffic provides the market-hours cadence.
 */

interface LiveState {
  inflight: Promise<unknown> | null;
  lastAttempt: number;
}

const globalForLive = globalThis as unknown as { __live?: LiveState };
const state: LiveState =
  globalForLive.__live ?? (globalForLive.__live = { inflight: null, lastAttempt: 0 });

/** Minimum gap between refresh attempts per instance, even after failures. */
const ATTEMPT_BACKOFF_MS = 90 * 1000;

export async function refreshStocksIfStale(): Promise<void> {
  if (!isMarketLive(new Date(), config.nseHolidays)) return;

  const stocks = await getStocks();
  let newest = 0;
  for (const s of stocks) {
    const t = Date.parse(s.lastUpdated);
    if (Number.isFinite(t) && t > newest) newest = t;
  }
  if (Date.now() - newest < config.liveRefreshSeconds * 1000) return;

  if (state.inflight) {
    await state.inflight;
    return;
  }
  if (Date.now() - state.lastAttempt < ATTEMPT_BACKOFF_MS) return;

  state.lastAttempt = Date.now();
  state.inflight = refreshStocks() // audited internally; never throws
    .catch(() => {})
    .finally(() => {
      state.inflight = null;
    });
  await state.inflight;
}
