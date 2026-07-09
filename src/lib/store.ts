import { promises as fs } from "fs";
import path from "path";
import { getSql } from "./db/client";
import type { Fund, RefreshAudit, Stock } from "./types";

/**
 * Data access layer with three tiers:
 *   1. In-memory cache (per serverless instance, short TTL) — hot path.
 *   2. Postgres, when DATABASE_URL is configured — durable store.
 *   3. Bundled seed JSON in data/seed/ — always-works fallback so the app
 *      is usable with zero configuration and when live sources are down.
 */

// Short TTL so live-refreshed quotes propagate across serverless instances
// (each instance re-reads the DB at most once a minute).
const CACHE_TTL_MS = 60 * 1000;

interface Cache {
  stocks: { data: Stocks; at: number } | null;
  funds: { data: Funds; at: number } | null;
  memAudits: RefreshAudit[]; // audit fallback when no DB is configured
}
type Stocks = Stock[];
type Funds = Fund[];

const globalForStore = globalThis as unknown as { __store?: Cache };
const cache: Cache =
  globalForStore.__store ?? (globalForStore.__store = { stocks: null, funds: null, memAudits: [] });

// --- Seed fallback ---------------------------------------------------------

async function readSeed<T>(file: string): Promise<T[]> {
  try {
    const p = path.join(process.cwd(), "data", "seed", file);
    return JSON.parse(await fs.readFile(p, "utf8")) as T[];
  } catch {
    return [];
  }
}

// --- Row mapping -----------------------------------------------------------

type Row = Record<string, unknown>;
const num = (v: unknown): number | null => (v == null ? null : Number(v));
const iso = (v: unknown): string | null => {
  if (v == null) return null;
  const d = new Date(v as string | Date);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

function rowToStock(r: Row): Stock {
  return {
    symbol: String(r.symbol),
    name: String(r.name),
    sector: String(r.sector),
    capBucket: r.cap_bucket as Stock["capBucket"],
    indices: Array.isArray(r.indices) ? (r.indices as string[]) : [],
    price: num(r.price),
    changePct: num(r.change_pct),
    volume: num(r.volume),
    pe: num(r.pe),
    yearHigh: num(r.year_high),
    yearLow: num(r.year_low),
    lastUpdated: iso(r.last_updated) ?? new Date(0).toISOString(),
  };
}

function rowToFund(r: Row): Fund {
  return {
    schemeCode: String(r.scheme_code),
    schemeName: String(r.scheme_name),
    amc: String(r.amc),
    category: String(r.category),
    subCategory: String(r.sub_category),
    aumCr: num(r.aum_cr),
    nav: num(r.nav),
    navDate: iso(r.nav_date)?.slice(0, 10) ?? null,
    returns1y: num(r.returns_1y),
    returns3y: num(r.returns_3y),
    returns5y: num(r.returns_5y),
    risk: (r.risk as Fund["risk"]) ?? "Unknown",
    launchDate: iso(r.launch_date)?.slice(0, 10) ?? null,
    lastUpdated: iso(r.last_updated) ?? new Date(0).toISOString(),
  };
}

// --- Reads -----------------------------------------------------------------

export async function getStocks(): Promise<Stock[]> {
  if (cache.stocks && Date.now() - cache.stocks.at < CACHE_TTL_MS) {
    return cache.stocks.data;
  }
  const sql = getSql();
  if (sql) {
    try {
      const rows = await sql`select * from stocks`;
      if (rows.length > 0) {
        const data = rows.map(rowToStock);
        cache.stocks = { data, at: Date.now() };
        return data;
      }
    } catch (e) {
      console.error("stocks: DB read failed, falling back to seed:", e);
    }
  }
  const data = await readSeed<Stock>("stocks.json");
  cache.stocks = { data, at: Date.now() };
  return data;
}

export async function getFunds(): Promise<Fund[]> {
  if (cache.funds && Date.now() - cache.funds.at < CACHE_TTL_MS) {
    return cache.funds.data;
  }
  const sql = getSql();
  if (sql) {
    try {
      const rows = await sql`select * from funds`;
      if (rows.length > 0) {
        const data = rows.map(rowToFund);
        cache.funds = { data, at: Date.now() };
        return data;
      }
    } catch (e) {
      console.error("funds: DB read failed, falling back to seed:", e);
    }
  }
  const data = await readSeed<Fund>("funds.json");
  cache.funds = { data, at: Date.now() };
  return data;
}

// --- Writes ------------------------------------------------------------------

const CHUNK = 500;

export async function saveStocks(stocks: Stock[]): Promise<void> {
  cache.stocks = { data: stocks, at: Date.now() };
  const sql = getSql();
  if (!sql) return;
  for (let i = 0; i < stocks.length; i += CHUNK) {
    const rows = stocks.slice(i, i + CHUNK).map((s) => ({
      symbol: s.symbol,
      name: s.name,
      sector: s.sector,
      cap_bucket: s.capBucket,
      indices: JSON.stringify(s.indices),
      price: s.price,
      change_pct: s.changePct,
      volume: s.volume,
      pe: s.pe,
      year_high: s.yearHigh,
      year_low: s.yearLow,
      last_updated: s.lastUpdated,
    }));
    await sql`
      insert into stocks ${sql(rows)}
      on conflict (symbol) do update set
        name = excluded.name,
        sector = excluded.sector,
        cap_bucket = excluded.cap_bucket,
        indices = excluded.indices,
        price = excluded.price,
        change_pct = excluded.change_pct,
        volume = excluded.volume,
        pe = excluded.pe,
        year_high = excluded.year_high,
        year_low = excluded.year_low,
        last_updated = excluded.last_updated
    `;
  }
}

export async function saveFunds(funds: Fund[]): Promise<void> {
  cache.funds = { data: funds, at: Date.now() };
  const sql = getSql();
  if (!sql) return;
  for (let i = 0; i < funds.length; i += CHUNK) {
    const rows = funds.slice(i, i + CHUNK).map((f) => ({
      scheme_code: f.schemeCode,
      scheme_name: f.schemeName,
      amc: f.amc,
      category: f.category,
      sub_category: f.subCategory,
      aum_cr: f.aumCr,
      nav: f.nav,
      nav_date: f.navDate,
      returns_1y: f.returns1y,
      returns_3y: f.returns3y,
      returns_5y: f.returns5y,
      risk: f.risk,
      launch_date: f.launchDate,
      last_updated: f.lastUpdated,
    }));
    await sql`
      insert into funds ${sql(rows)}
      on conflict (scheme_code) do update set
        scheme_name = excluded.scheme_name,
        amc = excluded.amc,
        category = excluded.category,
        sub_category = excluded.sub_category,
        aum_cr = excluded.aum_cr,
        nav = excluded.nav,
        nav_date = excluded.nav_date,
        returns_1y = excluded.returns_1y,
        returns_3y = excluded.returns_3y,
        returns_5y = excluded.returns_5y,
        risk = excluded.risk,
        launch_date = excluded.launch_date,
        last_updated = excluded.last_updated
    `;
  }
}

/** Cache a raw source payload for audit/replay. No-op without a DB. */
export async function saveRawSnapshot(source: string, payload: string): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  try {
    // Cap stored payload at ~2 MB to keep the table manageable.
    await sql`insert into raw_snapshots (source, payload) values (${source}, ${payload.slice(0, 2_000_000)})`;
  } catch (e) {
    console.error("raw snapshot insert failed:", e);
  }
}

// --- Audit log ---------------------------------------------------------------

export async function recordAudit(audit: Omit<RefreshAudit, "id">): Promise<void> {
  const sql = getSql();
  if (sql) {
    try {
      await sql`
        insert into refresh_audit (source, started_at, finished_at, ok, records_upserted, message)
        values (${audit.source}, ${audit.startedAt}, ${audit.finishedAt}, ${audit.ok},
                ${audit.recordsUpserted}, ${audit.message})
      `;
      return;
    } catch (e) {
      console.error("audit insert failed, keeping in memory:", e);
    }
  }
  cache.memAudits.unshift({ id: String(Date.now()), ...audit });
  cache.memAudits.length = Math.min(cache.memAudits.length, 100);
}

export async function getAudits(limit = 50): Promise<RefreshAudit[]> {
  const sql = getSql();
  if (sql) {
    try {
      const rows = await sql`
        select * from refresh_audit order by finished_at desc limit ${limit}
      `;
      return rows.map((r) => ({
        id: String(r.id),
        source: String(r.source),
        startedAt: iso(r.started_at) ?? "",
        finishedAt: iso(r.finished_at) ?? "",
        ok: Boolean(r.ok),
        recordsUpserted: Number(r.records_upserted),
        message: String(r.message),
      }));
    } catch (e) {
      console.error("audit read failed:", e);
    }
  }
  return cache.memAudits.slice(0, limit);
}

/** Force the next read to hit the DB/seed again (used after refresh). */
export function invalidateCache(): void {
  cache.stocks = null;
  cache.funds = null;
}
