/**
 * Resolve the Postgres connection string. We read DATABASE_URL first (explicit
 * opt-in), then fall back to the env var names the Supabase and Vercel Postgres
 * integrations set automatically — so "connect Supabase in the dashboard" is
 * enough, with no manual DATABASE_URL needed.
 *
 * Preference order favours a POOLED connection for the serverless runtime;
 * `databaseDirectUrl` prefers a DIRECT (non-pooled) connection for DDL/migrations.
 */
function resolveDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL || // Supabase/Vercel: pooled, pgbouncer
    process.env.POSTGRES_URL || // Supabase/Vercel: pooled (transaction mode)
    process.env.POSTGRES_URL_NON_POOLING || // direct fallback
    ""
  );
}

function resolveDirectDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING || // Supabase/Vercel: direct (5432)
    resolveDatabaseUrl()
  );
}

/**
 * All external source URLs come from environment variables so sources can be
 * swapped without code changes. Defaults point at free/official endpoints.
 */
export const config = {
  databaseUrl: resolveDatabaseUrl(),
  /** Direct (non-pooled) connection, preferred for schema DDL. */
  databaseDirectUrl: resolveDirectDatabaseUrl(),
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
