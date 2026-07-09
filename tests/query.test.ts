import { describe, expect, it } from "vitest";
import { queryFunds, queryStocks, sortBy, unifiedSearch } from "@/lib/query";
import type { Fund, Stock } from "@/lib/types";

const NOW = "2026-07-09T00:00:00.000Z";

const stock = (over: Partial<Stock>): Stock => ({
  symbol: "X",
  name: "X Ltd",
  sector: "Unknown",
  capBucket: "large",
  indices: ["NIFTY 50"],
  price: 100,
  changePct: 0,
  volume: 1000,
  pe: 20,
  yearHigh: null,
  yearLow: null,
  lastUpdated: NOW,
  ...over,
});

const fund = (over: Partial<Fund>): Fund => ({
  schemeCode: "1",
  schemeName: "Fund",
  amc: "AMC",
  category: "Equity",
  subCategory: "Large Cap Fund",
  aumCr: 1000,
  nav: 100,
  navDate: "2026-07-08",
  returns1y: 10,
  returns3y: 10,
  returns5y: 10,
  risk: "Very High",
  launchDate: null,
  lastUpdated: NOW,
  ...over,
});

const STOCKS = [
  stock({ symbol: "TCS", name: "Tata Consultancy Services", sector: "Information Technology", changePct: -0.5 }),
  stock({ symbol: "RELIANCE", name: "Reliance Industries", sector: "Oil & Gas", changePct: 1.2 }),
  stock({ symbol: "INFY", name: "Infosys", sector: "Information Technology", changePct: 0.8, pe: null }),
  stock({ symbol: "FEDERALBNK", name: "Federal Bank", sector: "Financial Services", capBucket: "mid", changePct: 0.9 }),
];

const FUNDS = [
  fund({ schemeCode: "100", schemeName: "HDFC Flexi Cap Fund", amc: "HDFC Mutual Fund", subCategory: "Flexi Cap Fund", aumCr: 66890, returns1y: 21.6 }),
  fund({ schemeCode: "200", schemeName: "Axis Bluechip Fund", amc: "Axis Mutual Fund", aumCr: 33420, returns1y: 14.2 }),
  fund({ schemeCode: "300", schemeName: "HDFC Liquid Fund", amc: "HDFC Mutual Fund", category: "Debt", subCategory: "Liquid Fund", risk: "Low", aumCr: 68140, returns1y: 7.1 }),
  fund({ schemeCode: "400", schemeName: "No Returns Fund", returns1y: null, aumCr: null }),
];

describe("sortBy", () => {
  it("sorts descending with '-' prefix and puts nulls last either way", () => {
    const byPeDesc = sortBy(STOCKS, "-pe", ["pe"]);
    expect(byPeDesc[byPeDesc.length - 1].symbol).toBe("INFY");
    const byPeAsc = sortBy(STOCKS, "pe", ["pe"]);
    expect(byPeAsc[byPeAsc.length - 1].symbol).toBe("INFY");
  });

  it("ignores unknown sort fields", () => {
    expect(sortBy(STOCKS, "hack", ["pe"])).toEqual(STOCKS);
  });
});

describe("queryStocks", () => {
  it("filters by sector and cap", () => {
    const r = queryStocks(STOCKS, { sector: "information technology" });
    expect(r.items.map((s) => s.symbol).sort()).toEqual(["INFY", "TCS"]);
    const mid = queryStocks(STOCKS, { cap: "mid" });
    expect(mid.items.map((s) => s.symbol)).toEqual(["FEDERALBNK"]);
  });

  it("free-text matches symbol, name, and sector", () => {
    expect(queryStocks(STOCKS, { q: "tata" }).items[0].symbol).toBe("TCS");
    expect(queryStocks(STOCKS, { q: "financial" }).items[0].symbol).toBe("FEDERALBNK");
  });

  it("paginates and clamps page size", () => {
    const r = queryStocks(STOCKS, { page: 2, pageSize: 2, sort: "symbol" });
    expect(r.total).toBe(4);
    expect(r.items).toHaveLength(2);
    expect(r.page).toBe(2);
    const clamped = queryStocks(STOCKS, { pageSize: 9999 });
    expect(clamped.pageSize).toBe(100);
  });
});

describe("queryFunds", () => {
  it("filters by category, AMC, risk, and AUM floor", () => {
    expect(queryFunds(FUNDS, { category: "Debt" }).items[0].schemeCode).toBe("300");
    expect(queryFunds(FUNDS, { amc: "hdfc" }).total).toBe(2);
    expect(queryFunds(FUNDS, { risk: "low" }).items[0].schemeCode).toBe("300");
    expect(queryFunds(FUNDS, { minAum: 50000 }).total).toBe(2);
  });

  it("excludes null-return funds when filtering by minimum return", () => {
    const r = queryFunds(FUNDS, { minReturn1y: 10 });
    expect(r.items.map((f) => f.schemeCode).sort()).toEqual(["100", "200"]);
  });

  it("sorts by returns with nulls last", () => {
    const r = queryFunds(FUNDS, { sort: "-returns1y" });
    expect(r.items[0].schemeCode).toBe("100");
    expect(r.items[r.items.length - 1].schemeCode).toBe("400");
  });
});

describe("unifiedSearch", () => {
  it("returns hits from both asset types", () => {
    const hits = unifiedSearch(STOCKS, FUNDS, "hdfc");
    expect(hits.every((h) => h.kind === "fund")).toBe(true);
    expect(hits.length).toBe(2);
  });

  it("ranks prefix matches above substring matches", () => {
    const hits = unifiedSearch(STOCKS, FUNDS, "rel");
    expect(hits[0].id).toBe("RELIANCE");
  });

  it("returns nothing for blank queries and respects the limit", () => {
    expect(unifiedSearch(STOCKS, FUNDS, "  ")).toEqual([]);
    expect(unifiedSearch(STOCKS, FUNDS, "fund", 2)).toHaveLength(2);
  });
});
