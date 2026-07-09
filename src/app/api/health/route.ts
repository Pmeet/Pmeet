import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { getSql } from "@/lib/db/client";
import { getAudits } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — one-glance status of the data backend. Open this after
 * connecting a database to confirm the app is actually using it. Reports no
 * secrets (only which env var provided the connection and the DB host).
 */
export async function GET() {
  const envVar = process.env.DATABASE_URL
    ? "DATABASE_URL"
    : process.env.POSTGRES_PRISMA_URL
      ? "POSTGRES_PRISMA_URL"
      : process.env.POSTGRES_URL
        ? "POSTGRES_URL"
        : process.env.POSTGRES_URL_NON_POOLING
          ? "POSTGRES_URL_NON_POOLING"
          : null;

  let host: string | null = null;
  try {
    if (config.databaseUrl) host = new URL(config.databaseUrl).host;
  } catch {
    /* unparseable connection string */
  }

  const result: {
    databaseConfigured: boolean;
    connectionFrom: string | null;
    host: string | null;
    databaseConnected: boolean;
    tables: Record<string, number | "missing">;
    dataSource: "database" | "seed";
    lastRefresh: { source: string; ok: boolean; finishedAt: string } | null;
    error?: string;
  } = {
    databaseConfigured: Boolean(config.databaseUrl),
    connectionFrom: envVar,
    host,
    databaseConnected: false,
    tables: {},
    dataSource: "seed",
    lastRefresh: null,
  };

  const sql = getSql();
  if (sql) {
    try {
      for (const table of ["stocks", "funds", "price_history", "nav_history"]) {
        try {
          const rows = await sql`select count(*)::int as n from ${sql(table)}`;
          result.tables[table] = rows[0].n as number;
        } catch {
          result.tables[table] = "missing"; // table not created yet
        }
      }
      result.databaseConnected = true;
      // We serve from the DB only when a core table has rows.
      const stockCount = result.tables.stocks;
      const fundCount = result.tables.funds;
      if ((typeof stockCount === "number" && stockCount > 0) ||
          (typeof fundCount === "number" && fundCount > 0)) {
        result.dataSource = "database";
      }
      const audits = await getAudits(1);
      if (audits[0]) {
        result.lastRefresh = {
          source: audits[0].source,
          ok: audits[0].ok,
          finishedAt: audits[0].finishedAt,
        };
      }
    } catch (e) {
      result.error = (e as Error).message;
    }
  }

  const ok = !result.databaseConfigured || result.databaseConnected;
  return NextResponse.json(result, {
    status: ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
