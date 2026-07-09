import postgres from "postgres";
import { config } from "../config";

export type Sql = ReturnType<typeof postgres>;

/**
 * Lazy Postgres singleton, kept on globalThis so Next.js dev-mode HMR and
 * serverless warm starts reuse one pool. Returns null when DATABASE_URL is
 * unset — callers fall back to seed data + in-memory state.
 */
const globalForDb = globalThis as unknown as { __sql?: Sql | null };

/**
 * Supabase's transaction-mode pooler (port 6543, host "…pooler.supabase.com")
 * and other pgbouncer transaction poolers do not support prepared statements,
 * which the postgres.js driver uses by default. Detect that and disable them.
 */
function isTransactionPooler(url: string): boolean {
  return url.includes(":6543") || url.includes("pooler.supabase") || url.includes("pgbouncer=true");
}

export function getSql(): Sql | null {
  if (!config.databaseUrl) return null;
  if (globalForDb.__sql === undefined) {
    const url = config.databaseUrl;
    const local = url.includes("localhost") || url.includes("127.0.0.1");
    globalForDb.__sql = postgres(url, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      // Supabase/Neon pooled connections require SSL; local Postgres may not.
      ssl: local ? undefined : "require",
      // Required for pgbouncer transaction-mode pooling (Supabase :6543).
      prepare: isTransactionPooler(url) ? false : undefined,
    });
  }
  return globalForDb.__sql ?? null;
}
