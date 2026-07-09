import { describe, expect, it } from "vitest";
import { capBucketForIndex, mergeStocks, normalizeIndexPayload } from "@/lib/transforms/nse";
import type { Stock } from "@/lib/types";

const NOW = "2026-07-09T00:00:00.000Z";

const PAYLOAD = {
  data: [
    { symbol: "NIFTY 50", priority: 1, lastPrice: 24500.1 }, // index summary row
    {
      symbol: "RELIANCE",
      lastPrice: 3125.4,
      pChange: 0.62,
      totalTradedVolume: 6210000,
      yearHigh: 3310,
      yearLow: 2540.2,
      meta: { companyName: "Reliance Industries Ltd", industry: "Oil Gas & Consumable Fuels" },
    },
    {
      symbol: "TCS",
      lastPrice: 4210.9,
      pChange: -0.35,
      meta: { companyName: "Tata Consultancy Services Ltd", industry: "Information Technology" },
    },
    { lastPrice: 100 }, // no symbol — dropped
  ],
};

describe("capBucketForIndex", () => {
  it("maps index names to cap buckets", () => {
    expect(capBucketForIndex("NIFTY 50")).toBe("large");
    expect(capBucketForIndex("NIFTY NEXT 50")).toBe("large");
    expect(capBucketForIndex("NIFTY MIDCAP 50")).toBe("mid");
    expect(capBucketForIndex("NIFTY SMALLCAP 100")).toBe("small");
  });
});

describe("normalizeIndexPayload", () => {
  const stocks = normalizeIndexPayload(PAYLOAD, "NIFTY 50", NOW);

  it("drops the index summary row and rows without symbols", () => {
    expect(stocks.map((s) => s.symbol)).toEqual(["RELIANCE", "TCS"]);
  });

  it("maps fields and fills nulls for missing data", () => {
    const rel = stocks[0];
    expect(rel.name).toBe("Reliance Industries Ltd");
    expect(rel.sector).toBe("Oil Gas & Consumable Fuels");
    expect(rel.capBucket).toBe("large");
    expect(rel.indices).toEqual(["NIFTY 50"]);
    expect(rel.price).toBeCloseTo(3125.4);
    expect(rel.volume).toBe(6210000);

    const tcs = stocks[1];
    expect(tcs.volume).toBeNull();
    expect(tcs.yearHigh).toBeNull();
  });

  it("handles an empty payload", () => {
    expect(normalizeIndexPayload({}, "NIFTY 50", NOW)).toEqual([]);
  });
});

describe("mergeStocks", () => {
  const base: Stock = {
    symbol: "TCS",
    name: "Tata Consultancy Services Ltd",
    sector: "Information Technology",
    capBucket: "large",
    indices: ["NIFTY 50"],
    price: 4200,
    changePct: 0.1,
    volume: 1000,
    pe: 30.2,
    yearHigh: 4585,
    yearLow: 3591.5,
    lastUpdated: "2026-07-01T00:00:00.000Z",
  };

  it("accumulates index memberships and keeps the higher cap bucket", () => {
    const fresh: Stock = {
      ...base,
      capBucket: "mid",
      indices: ["NIFTY MIDCAP 50"],
      price: 4300,
      pe: null,
      lastUpdated: NOW,
    };
    const merged = mergeStocks([base], [fresh]);
    expect(merged).toHaveLength(1);
    expect(merged[0].indices.sort()).toEqual(["NIFTY 50", "NIFTY MIDCAP 50"]);
    expect(merged[0].capBucket).toBe("large"); // higher bucket wins
    expect(merged[0].price).toBe(4300); // fresh price wins
    expect(merged[0].pe).toBe(30.2); // null never erases known data
  });

  it("adds new symbols", () => {
    const fresh = normalizeIndexPayload(PAYLOAD, "NIFTY 50", NOW);
    const merged = mergeStocks([base], fresh);
    expect(merged.map((s) => s.symbol).sort()).toEqual(["RELIANCE", "TCS"]);
  });
});
