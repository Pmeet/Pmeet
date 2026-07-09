/**
 * All external source URLs come from environment variables so sources can be
 * swapped without code changes. Defaults point at free/official endpoints.
 */
export const config = {
  databaseUrl: process.env.DATABASE_URL || "",
  amfiNavUrl:
    process.env.AMFI_NAV_URL || "https://portal.amfiindia.com/spages/NAVAll.txt",
  nseIndexUrl:
    process.env.NSE_INDEX_URL ||
    "https://www.nseindia.com/api/equity-stockIndices?index={INDEX}",
  nseHomeUrl: process.env.NSE_HOME_URL || "https://www.nseindia.com",
  nseIndices: (process.env.NSE_INDICES || "NIFTY 50,NIFTY NEXT 50,NIFTY MIDCAP 50")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  mfHistoryUrl: process.env.MF_HISTORY_URL || "",
  cronSecret: process.env.CRON_SECRET || "",
  /** How old stock quotes may get during market hours before a refresh. */
  liveRefreshSeconds: Number(process.env.LIVE_REFRESH_SECONDS || 180),
  /** NSE trading holidays (YYYY-MM-DD, comma-separated) to skip polling on. */
  nseHolidays: (process.env.NSE_HOLIDAYS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
