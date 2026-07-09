/**
 * NSE market-hours logic. Pure and client-safe (fixed IST offset, no DST),
 * so the browser can decide when to poll and the server when to refresh.
 * Regular session: 09:15–15:30 IST, Monday–Friday, excluding holidays.
 */

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+5:30

export const MARKET_OPEN_MINUTES = 9 * 60 + 15; // 09:15 IST
export const MARKET_CLOSE_MINUTES = 15 * 60 + 30; // 15:30 IST

interface IstParts {
  /** 0 = Sunday … 6 = Saturday, in IST. */
  day: number;
  /** Minutes since IST midnight. */
  minutes: number;
  /** IST calendar date as YYYY-MM-DD (for holiday checks). */
  isoDate: string;
}

export function istParts(date: Date): IstParts {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    day: ist.getUTCDay(),
    minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
    isoDate: ist.toISOString().slice(0, 10),
  };
}

/** True during the regular NSE trading session. Drives the UI "live" badge. */
export function isMarketOpen(date: Date = new Date(), holidays: string[] = []): boolean {
  const { day, minutes, isoDate } = istParts(date);
  if (day === 0 || day === 6) return false;
  if (holidays.includes(isoDate)) return false;
  return minutes >= MARKET_OPEN_MINUTES && minutes < MARKET_CLOSE_MINUTES;
}

/**
 * True while prices are still worth refreshing: the trading session plus a
 * short grace window after the close so the final/closing prices get pulled.
 */
export function isMarketLive(
  date: Date = new Date(),
  holidays: string[] = [],
  graceMinutes = 15
): boolean {
  const { day, minutes, isoDate } = istParts(date);
  if (day === 0 || day === 6) return false;
  if (holidays.includes(isoDate)) return false;
  return minutes >= MARKET_OPEN_MINUTES && minutes < MARKET_CLOSE_MINUTES + graceMinutes;
}
