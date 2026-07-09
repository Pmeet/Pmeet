import postgres from "postgres";
import { config } from "../config";

export type Sql = ReturnType<typeof postgres>;

/**
 * Lazy Postgres singleton, kept on globalThis so Next.js dev-mode HMR and
 * serverless warm starts reuse one pool. Returns null when DATABASE_URL is
 * unset — callers fall back to seed data + in-memory state.
 */
const globalForDb = globalThis as unknown as { __sql?: Sql | null };

export function getSql(): Sql | null {
  if (!config.databaseUrl) return null;
  if (globalForDb.__sql === undefined) {
    globalForDb.__sql = postgres(config.databaseUrl, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      // Supabase/Neon pooled connections require SSL; local Postgres may not.
      ssl: config.databaseUrl.includes("localhost") ? undefined : "require",
    });
  }
  return globalForDb.__sql ?? null;
}
