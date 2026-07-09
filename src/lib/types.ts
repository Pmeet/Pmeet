export type CapBucket = "large" | "mid" | "small" | "unknown";

export interface Stock {
  symbol: string;
  name: string;
  sector: string;
  capBucket: CapBucket;
  /** Index memberships, e.g. ["NIFTY 50"]. */
  indices: string[];
  /** Last traded price in ₹. */
  price: number | null;
  /** Day change in percent. */
  changePct: number | null;
  /** Traded volume (shares). */
  volume: number | null;
  /** Price-to-earnings ratio, when the source provides it. */
  pe: number | null;
  /** 52-week high/low in ₹, when available. */
  yearHigh: number | null;
  yearLow: number | null;
  lastUpdated: string; // ISO timestamp
}

export type RiskLabel =
  | "Low"
  | "Low to Moderate"
  | "Moderate"
  | "Moderately High"
  | "High"
  | "Very High"
  | "Unknown";

export interface Fund {
  schemeCode: string;
  schemeName: string;
  amc: string;
  /** Broad category, e.g. "Equity", "Debt", "Hybrid". */
  category: string;
  /** Sub-category, e.g. "Large Cap Fund", "Liquid Fund". */
  subCategory: string;
  /** Assets under management in ₹ crore. */
  aumCr: number | null;
  nav: number | null;
  navDate: string | null; // ISO date of the NAV
  returns1y: number | null;
  returns3y: number | null; // annualised
  returns5y: number | null; // annualised
  risk: RiskLabel;
  launchDate: string | null; // ISO date
  lastUpdated: string; // ISO timestamp
}

export interface RefreshAudit {
  id: string;
  source: string; // "amfi" | "nse" | "mf-history"
  startedAt: string;
  finishedAt: string;
  ok: boolean;
  recordsUpserted: number;
  message: string;
}

export type AssetKind = "stock" | "fund";

export interface SearchHit {
  kind: AssetKind;
  id: string; // symbol or schemeCode
  title: string;
  subtitle: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
