import { describe, expect, it } from "vitest";
import {
  computeReturns,
  inferRisk,
  mergeNavIntoFunds,
  parseAmfiDate,
  parseNavAll,
  parseSectionHeader,
} from "@/lib/transforms/amfi";
import type { Fund } from "@/lib/types";

const SAMPLE = `Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date

Open Ended Schemes(Equity Scheme - Large Cap Fund)

Axis Mutual Fund

120465;INF846K01EW2;-;Axis Bluechip Fund - Direct Plan - Growth;58.4321;08-Jul-2026
120466;INF846K01EX0;-;Axis Bluechip Fund - Regular Plan - Growth;51.2100;08-Jul-2026

HDFC Mutual Fund

118825;INF179K01BB8;-;HDFC Top 100 Fund - Direct Plan - Growth;1123.5560;08-Jul-2026

Open Ended Schemes(Debt Scheme - Liquid Fund)

HDFC Mutual Fund

118701;INF179K01VE4;INF179K01VF1;HDFC Liquid Fund - Direct Plan - Growth;5124.8700;08-Jul-2026
999999;INF000000000;-;Broken NAV Fund;N.A.;08-Jul-2026
`;

describe("parseAmfiDate", () => {
  it("converts AMFI dates to ISO", () => {
    expect(parseAmfiDate("08-Jul-2026")).toBe("2026-07-08");
    expect(parseAmfiDate("1-Jan-2020")).toBe("2020-01-01");
  });
  it("returns null for malformed dates", () => {
    expect(parseAmfiDate("")).toBeNull();
    expect(parseAmfiDate("2026-07-08")).toBeNull();
    expect(parseAmfiDate("08-Julx-2026")).toBeNull();
  });
});

describe("parseSectionHeader", () => {
  it("splits category and sub-category", () => {
    expect(parseSectionHeader("Open Ended Schemes(Equity Scheme - Large Cap Fund)")).toEqual({
      category: "Equity",
      subCategory: "Large Cap Fund",
    });
  });
  it("handles headers without a sub-category", () => {
    expect(parseSectionHeader("Open Ended Schemes(Solution Oriented Scheme)")).toEqual({
      category: "Solution Oriented",
      subCategory: "Solution Oriented Scheme",
    });
  });
  it("rejects AMC name lines", () => {
    expect(parseSectionHeader("Axis Mutual Fund")).toBeNull();
  });
});

describe("parseNavAll", () => {
  const rows = parseNavAll(SAMPLE);

  it("parses all scheme rows and skips the header", () => {
    expect(rows).toHaveLength(5);
  });

  it("attributes AMC and category from surrounding lines", () => {
    const axis = rows.find((r) => r.schemeCode === "120465")!;
    expect(axis.amc).toBe("Axis Mutual Fund");
    expect(axis.category).toBe("Equity");
    expect(axis.subCategory).toBe("Large Cap Fund");
    expect(axis.nav).toBeCloseTo(58.4321);
    expect(axis.navDate).toBe("2026-07-08");

    const liquid = rows.find((r) => r.schemeCode === "118701")!;
    expect(liquid.amc).toBe("HDFC Mutual Fund");
    expect(liquid.category).toBe("Debt");
    expect(liquid.subCategory).toBe("Liquid Fund");
  });

  it("keeps schemes with unparseable NAV as null", () => {
    const broken = rows.find((r) => r.schemeCode === "999999")!;
    expect(broken.nav).toBeNull();
  });
});

describe("mergeNavIntoFunds", () => {
  const existing: Fund = {
    schemeCode: "120465",
    schemeName: "Old Name",
    amc: "Axis Mutual Fund",
    category: "Equity",
    subCategory: "Large Cap Fund",
    aumCr: 33420,
    nav: 50,
    navDate: "2026-01-01",
    returns1y: 14.2,
    returns3y: 12.8,
    returns5y: 13.6,
    risk: "Very High",
    launchDate: "2013-01-01",
    lastUpdated: "2026-01-01T00:00:00.000Z",
  };

  it("updates NAV while preserving enrichment fields", () => {
    const rows = parseNavAll(SAMPLE);
    const merged = mergeNavIntoFunds([existing], rows, "2026-07-09T00:00:00.000Z");
    const fund = merged.find((f) => f.schemeCode === "120465")!;
    expect(fund.nav).toBeCloseTo(58.4321);
    expect(fund.aumCr).toBe(33420); // preserved — AMFI dump has no AUM
    expect(fund.returns1y).toBe(14.2); // preserved
    expect(fund.schemeName).toBe("Axis Bluechip Fund - Direct Plan - Growth");
  });

  it("creates new funds with inferred risk", () => {
    const merged = mergeNavIntoFunds([], parseNavAll(SAMPLE), "2026-07-09T00:00:00.000Z");
    expect(merged).toHaveLength(5);
    const liquid = merged.find((f) => f.schemeCode === "118701")!;
    expect(liquid.risk).toBe("Low");
    expect(liquid.aumCr).toBeNull();
  });
});

describe("inferRisk", () => {
  it("classifies by asset class", () => {
    expect(inferRisk("Equity", "Small Cap Fund")).toBe("Very High");
    expect(inferRisk("Equity", "Large Cap Fund")).toBe("High");
    expect(inferRisk("Debt", "Liquid Fund")).toBe("Low");
    expect(inferRisk("Debt", "Corporate Bond Fund")).toBe("Low to Moderate");
    expect(inferRisk("Hybrid", "Aggressive Hybrid Fund")).toBe("Moderately High");
  });
});

describe("computeReturns", () => {
  const asOf = new Date("2026-07-08T00:00:00Z");

  it("computes simple 1Y and annualised 3Y/5Y returns", () => {
    const history = [
      { date: "2021-07-08", nav: 100 },
      { date: "2023-07-07", nav: 140 },
      { date: "2025-07-08", nav: 180 },
      { date: "2026-07-08", nav: 200 },
    ];
    const r = computeReturns(history, asOf);
    expect(r.returns1y).toBeCloseTo(11.11, 1); // 180 -> 200
    expect(r.returns3y).toBeCloseTo((Math.pow(200 / 140, 1 / 3) - 1) * 100, 1);
    expect(r.returns5y).toBeCloseTo((Math.pow(200 / 100, 1 / 5) - 1) * 100, 1);
  });

  it("returns null when history is too short", () => {
    const r = computeReturns(
      [
        { date: "2026-01-02", nav: 95 },
        { date: "2026-07-08", nav: 100 },
      ],
      asOf
    );
    expect(r.returns1y).toBeNull();
    expect(r.returns5y).toBeNull();
  });

  it("ignores invalid NAV entries and empty input", () => {
    expect(computeReturns([], asOf).returns1y).toBeNull();
    expect(computeReturns([{ date: "2026-07-08", nav: NaN }], asOf).returns1y).toBeNull();
  });
});
