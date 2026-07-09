import type { Fund, Paged, SearchHit, Stock } from "./types";

/** Shared filter/sort/paginate logic used by the API routes. Pure functions. */

export interface StockQuery {
  q?: string;
  sector?: string;
  cap?: string; // "large" | "mid" | "small"
  index?: string;
  sort?: string; // field name, prefix "-" for descending
  page?: number;
  pageSize?: number;
}

export interface FundQuery {
  q?: string;
  category?: string;
  subCategory?: string;
  amc?: string;
  risk?: string;
  minAum?: number;
  maxAum?: number;
  minReturn1y?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function paginate<T>(items: T[], page = 1, pageSize = DEFAULT_PAGE_SIZE): Paged<T> {
  const size = Math.min(Math.max(1, pageSize), MAX_PAGE_SIZE);
  const p = Math.max(1, page);
  return {
    items: items.slice((p - 1) * size, p * size),
    total: items.length,
    page: p,
    pageSize: size,
  };
}

/**
 * Sort by a field; "-field" sorts descending. Nulls always sort last
 * regardless of direction so missing data never floats to the top.
 */
export function sortBy<T>(items: T[], sort: string | undefined, allowed: string[]): T[] {
  if (!sort) return items;
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  if (!allowed.includes(field)) return items;
  return [...items].sort((a, b) => {
    const av = (a as Record<string, unknown>)[field];
    const bv = (b as Record<string, unknown>)[field];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    let cmp: number;
    if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
    else cmp = String(av).localeCompare(String(bv));
    return desc ? -cmp : cmp;
  });
}

const norm = (s: string) => s.toLowerCase().trim();

export function queryStocks(stocks: Stock[], q: StockQuery): Paged<Stock> {
  let items = stocks;
  if (q.q) {
    const needle = norm(q.q);
    items = items.filter(
      (s) =>
        norm(s.symbol).includes(needle) ||
        norm(s.name).includes(needle) ||
        norm(s.sector).includes(needle)
    );
  }
  if (q.sector) items = items.filter((s) => norm(s.sector) === norm(q.sector!));
  if (q.cap) items = items.filter((s) => s.capBucket === q.cap);
  if (q.index) {
    items = items.filter((s) => s.indices.some((i) => norm(i) === norm(q.index!)));
  }
  items = sortBy(items, q.sort, [
    "symbol", "name", "sector", "price", "changePct", "volume", "pe",
  ]);
  return paginate(items, q.page, q.pageSize);
}

export function queryFunds(funds: Fund[], q: FundQuery): Paged<Fund> {
  let items = funds;
  if (q.q) {
    const needle = norm(q.q);
    items = items.filter(
      (f) =>
        norm(f.schemeName).includes(needle) ||
        norm(f.amc).includes(needle) ||
        norm(f.subCategory).includes(needle) ||
        f.schemeCode === q.q!.trim()
    );
  }
  if (q.category) items = items.filter((f) => norm(f.category) === norm(q.category!));
  if (q.subCategory) {
    items = items.filter((f) => norm(f.subCategory) === norm(q.subCategory!));
  }
  if (q.amc) items = items.filter((f) => norm(f.amc).includes(norm(q.amc!)));
  if (q.risk) items = items.filter((f) => norm(f.risk) === norm(q.risk!));
  if (q.minAum != null) items = items.filter((f) => f.aumCr != null && f.aumCr >= q.minAum!);
  if (q.maxAum != null) items = items.filter((f) => f.aumCr != null && f.aumCr <= q.maxAum!);
  if (q.minReturn1y != null) {
    items = items.filter((f) => f.returns1y != null && f.returns1y >= q.minReturn1y!);
  }
  items = sortBy(items, q.sort, [
    "schemeName", "amc", "aumCr", "nav", "returns1y", "returns3y", "returns5y",
  ]);
  return paginate(items, q.page, q.pageSize);
}

/** Unified search across both asset types, ranked: prefix > word > substring. */
export function unifiedSearch(
  stocks: Stock[],
  funds: Fund[],
  q: string,
  limit = 20
): SearchHit[] {
  const needle = norm(q);
  if (!needle) return [];

  const score = (text: string): number => {
    const t = norm(text);
    if (t.startsWith(needle)) return 3;
    if (t.split(/\s+/).some((w) => w.startsWith(needle))) return 2;
    if (t.includes(needle)) return 1;
    return 0;
  };

  const hits: (SearchHit & { score: number })[] = [];
  for (const s of stocks) {
    const sc = Math.max(score(s.symbol) * 1.5, score(s.name), score(s.sector) * 0.5);
    if (sc > 0) {
      hits.push({
        kind: "stock",
        id: s.symbol,
        title: `${s.symbol} · ${s.name}`,
        subtitle: `${s.sector} · ${s.capBucket} cap`,
        score: sc,
      });
    }
  }
  for (const f of funds) {
    const sc = Math.max(score(f.schemeName), score(f.amc) * 0.8, score(f.subCategory) * 0.6);
    if (sc > 0) {
      hits.push({
        kind: "fund",
        id: f.schemeCode,
        title: f.schemeName,
        subtitle: `${f.amc} · ${f.subCategory}`,
        score: sc,
      });
    }
  }
  return hits
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(({ score: _score, ...hit }) => hit);
}
