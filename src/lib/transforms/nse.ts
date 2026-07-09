import type { CapBucket, Stock } from "../types";

/**
 * Normalizer for NSE's equity-stockIndices API payload
 * (https://www.nseindia.com/api/equity-stockIndices?index=NIFTY%2050).
 * Only the fields we rely on are typed; everything else is passed through.
 */
export interface NseIndexPayload {
  data?: NseIndexRow[];
}

export interface NseIndexRow {
  symbol?: string;
  priority?: number; // 1 marks the index summary row itself
  lastPrice?: number;
  pChange?: number;
  totalTradedVolume?: number;
  yearHigh?: number;
  yearLow?: number;
  perChange365d?: number;
  meta?: {
    symbol?: string;
    companyName?: string;
    industry?: string;
    isFNOSec?: boolean;
  };
}

/** Map an NSE index name to the market-cap bucket its constituents imply. */
export function capBucketForIndex(index: string): CapBucket {
  const i = index.toUpperCase();
  if (i.includes("SMALLCAP")) return "small";
  if (i.includes("MIDCAP")) return "mid";
  if (i.includes("NIFTY 50") || i.includes("NEXT 50") || i.includes("100")) {
    return "large";
  }
  return "unknown";
}

/**
 * Normalize one index payload into Stock records. Rows without a symbol and
 * the index's own summary row (priority 1, symbol equal to the index name)
 * are dropped.
 */
export function normalizeIndexPayload(
  payload: NseIndexPayload,
  indexName: string,
  now: string
): Stock[] {
  const bucket = capBucketForIndex(indexName);
  const out: Stock[] = [];
  for (const row of payload.data ?? []) {
    const symbol = (row.symbol ?? row.meta?.symbol ?? "").trim();
    if (!symbol) continue;
    if (row.priority === 1 || symbol.toUpperCase() === indexName.toUpperCase()) {
      continue; // the index summary row, not a constituent
    }
    out.push({
      symbol,
      name: row.meta?.companyName?.trim() || symbol,
      sector: row.meta?.industry?.trim() || "Unknown",
      capBucket: bucket,
      indices: [indexName],
      price: numOrNull(row.lastPrice),
      changePct: numOrNull(row.pChange),
      volume: numOrNull(row.totalTradedVolume),
      pe: null, // not present in this payload; enriched from other sources
      yearHigh: numOrNull(row.yearHigh),
      yearLow: numOrNull(row.yearLow),
      lastUpdated: now,
    });
  }
  return out;
}

/**
 * Merge stocks from multiple index fetches into an existing universe.
 * A symbol seen in several indices accumulates all memberships; the
 * highest-cap bucket wins (large > mid > small). Fields missing from the
 * fresh row fall back to the existing record so a partial payload never
 * erases known data.
 */
export function mergeStocks(existing: Stock[], fresh: Stock[]): Stock[] {
  const rank: Record<CapBucket, number> = { large: 3, mid: 2, small: 1, unknown: 0 };
  const bySymbol = new Map(existing.map((s) => [s.symbol, s]));
  for (const s of fresh) {
    const prev = bySymbol.get(s.symbol);
    if (!prev) {
      bySymbol.set(s.symbol, s);
      continue;
    }
    bySymbol.set(s.symbol, {
      ...prev,
      name: s.name !== s.symbol ? s.name : prev.name,
      sector: s.sector !== "Unknown" ? s.sector : prev.sector,
      capBucket: rank[s.capBucket] >= rank[prev.capBucket] ? s.capBucket : prev.capBucket,
      indices: [...new Set([...prev.indices, ...s.indices])],
      price: s.price ?? prev.price,
      changePct: s.changePct ?? prev.changePct,
      volume: s.volume ?? prev.volume,
      pe: s.pe ?? prev.pe,
      yearHigh: s.yearHigh ?? prev.yearHigh,
      yearLow: s.yearLow ?? prev.yearLow,
      lastUpdated: s.lastUpdated,
    });
  }
  return [...bySymbol.values()];
}

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
