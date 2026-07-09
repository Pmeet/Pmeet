import type { Fund, RiskLabel } from "../types";

/**
 * Parser for AMFI's daily NAVAll.txt dump.
 *
 * The file is semicolon-delimited with interleaved section headers:
 *
 *   Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date
 *   Open Ended Schemes(Equity Scheme - Large Cap Fund)
 *   Axis Mutual Fund
 *   120465;INF846K01EW2;-;Axis Bluechip Fund - Direct Plan - Growth;58.43;08-Jul-2026
 *
 * Lines without semicolons are either a scheme-structure header
 * ("Open Ended Schemes(<Category> - <Sub Category>)") or an AMC name.
 */

export interface AmfiRow {
  schemeCode: string;
  schemeName: string;
  amc: string;
  category: string;
  subCategory: string;
  nav: number | null;
  navDate: string | null; // ISO date
}

const MONTHS: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

/** Convert AMFI's "08-Jul-2026" to ISO "2026-07-08". Returns null if malformed. */
export function parseAmfiDate(raw: string): string | null {
  const m = raw.trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (!m) return null;
  const month = MONTHS[m[2].toLowerCase()];
  if (!month) return null;
  return `${m[3]}-${month}-${m[1].padStart(2, "0")}`;
}

/** Split "Open Ended Schemes(Equity Scheme - Large Cap Fund)" into parts. */
export function parseSectionHeader(
  line: string
): { category: string; subCategory: string } | null {
  const m = line.match(/^(?:Open|Close|Interval)[\w\s]*Schemes?\s*\(([^)]*)\)/i);
  if (!m) return null;
  const inner = m[1].trim();
  const dash = inner.indexOf(" - ");
  if (dash === -1) return { category: cleanCategory(inner), subCategory: inner };
  return {
    category: cleanCategory(inner.slice(0, dash).trim()),
    subCategory: inner.slice(dash + 3).trim(),
  };
}

function cleanCategory(raw: string): string {
  // "Equity Scheme" -> "Equity", "Debt Scheme" -> "Debt"
  return raw.replace(/\s*Scheme(s)?$/i, "").trim();
}

export function parseNavAll(text: string): AmfiRow[] {
  const rows: AmfiRow[] = [];
  let category = "Unknown";
  let subCategory = "Unknown";
  let amc = "Unknown";

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (!line.includes(";")) {
      const section = parseSectionHeader(line);
      if (section) {
        category = section.category;
        subCategory = section.subCategory;
      } else {
        amc = line; // AMC name line
      }
      continue;
    }

    const parts = line.split(";");
    if (parts.length < 6) continue;
    const [schemeCode, , , schemeName, navRaw, dateRaw] = parts;
    if (!/^\d+$/.test(schemeCode.trim())) continue; // skip the header row

    const nav = Number.parseFloat(navRaw);
    rows.push({
      schemeCode: schemeCode.trim(),
      schemeName: schemeName.trim(),
      amc,
      category,
      subCategory,
      nav: Number.isFinite(nav) ? nav : null,
      navDate: parseAmfiDate(dateRaw ?? ""),
    });
  }
  return rows;
}

/**
 * Merge freshly parsed AMFI rows into existing fund records, preserving
 * fields AMFI's NAV dump does not carry (AUM, returns, risk, launch date).
 */
export function mergeNavIntoFunds(
  existing: Fund[],
  rows: AmfiRow[],
  now: string
): Fund[] {
  const byCode = new Map(existing.map((f) => [f.schemeCode, f]));
  for (const row of rows) {
    const prev = byCode.get(row.schemeCode);
    if (prev) {
      byCode.set(row.schemeCode, {
        ...prev,
        schemeName: row.schemeName,
        amc: row.amc === "Unknown" ? prev.amc : row.amc,
        category: row.category === "Unknown" ? prev.category : row.category,
        subCategory:
          row.subCategory === "Unknown" ? prev.subCategory : row.subCategory,
        nav: row.nav ?? prev.nav,
        navDate: row.navDate ?? prev.navDate,
        lastUpdated: now,
      });
    } else {
      byCode.set(row.schemeCode, {
        schemeCode: row.schemeCode,
        schemeName: row.schemeName,
        amc: row.amc,
        category: row.category,
        subCategory: row.subCategory,
        aumCr: null,
        nav: row.nav,
        navDate: row.navDate,
        returns1y: null,
        returns3y: null,
        returns5y: null,
        risk: inferRisk(row.category, row.subCategory),
        launchDate: null,
        lastUpdated: now,
      });
    }
  }
  return [...byCode.values()];
}

/**
 * Coarse risk inference from SEBI category, used only when a scheme has no
 * riskometer label from seed data. SEBI's riskometer is the authoritative
 * source; this is a conservative approximation by asset class.
 */
export function inferRisk(category: string, subCategory: string): RiskLabel {
  const cat = category.toLowerCase();
  const sub = subCategory.toLowerCase();
  if (cat.includes("equity") || sub.includes("equity")) {
    return sub.includes("small") || sub.includes("sectoral") || sub.includes("thematic")
      ? "Very High"
      : "High";
  }
  if (cat.includes("hybrid")) return "Moderately High";
  if (cat.includes("debt") || cat.includes("income")) {
    if (sub.includes("overnight") || sub.includes("liquid")) return "Low";
    if (sub.includes("credit risk")) return "Moderately High";
    return "Low to Moderate";
  }
  if (cat.includes("other") && (sub.includes("index") || sub.includes("etf"))) {
    return "Very High";
  }
  return "Unknown";
}

/**
 * Compute point-to-point returns from a NAV history (e.g. mfapi.in payload).
 * History entries: { date: ISO "YYYY-MM-DD", nav: number }, any order.
 * Returns percentages; 3Y/5Y are annualised (CAGR). Null when the history
 * doesn't reach back far enough (with a 10-day grace for holidays).
 */
export function computeReturns(
  history: { date: string; nav: number }[],
  asOf: Date = new Date()
): { returns1y: number | null; returns3y: number | null; returns5y: number | null } {
  const sorted = [...history]
    .filter((h) => Number.isFinite(h.nav) && h.nav > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length < 2) {
    return { returns1y: null, returns3y: null, returns5y: null };
  }
  const latest = sorted[sorted.length - 1];

  const point = (years: number): number | null => {
    const target = new Date(asOf);
    target.setFullYear(target.getFullYear() - years);
    const targetIso = target.toISOString().slice(0, 10);
    // Latest entry on or before the target date.
    let candidate: { date: string; nav: number } | null = null;
    for (const h of sorted) {
      if (h.date <= targetIso) candidate = h;
      else break;
    }
    if (!candidate) {
      // Allow a small grace window after the target date (market holidays).
      const grace = new Date(target);
      grace.setDate(grace.getDate() + 10);
      const graceIso = grace.toISOString().slice(0, 10);
      candidate = sorted.find((h) => h.date <= graceIso) ?? null;
    }
    if (!candidate || candidate.date === latest.date) return null;
    const growth = latest.nav / candidate.nav;
    const pct =
      years <= 1 ? (growth - 1) * 100 : (Math.pow(growth, 1 / years) - 1) * 100;
    return Math.round(pct * 100) / 100;
  };

  return { returns1y: point(1), returns3y: point(3), returns5y: point(5) };
}
