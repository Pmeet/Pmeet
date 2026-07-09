import { describe, expect, it } from "vitest";
import { isMarketLive, isMarketOpen, istParts } from "@/lib/market";

// IST = UTC+5:30. 09:15 IST = 03:45 UTC; 15:30 IST = 10:00 UTC.
// 2026-07-09 is a Thursday; 2026-07-11 a Saturday; 2026-07-12 a Sunday.
const utc = (iso: string) => new Date(iso);

describe("istParts", () => {
  it("converts UTC to IST calendar parts", () => {
    // 20:00 UTC Thursday = 01:30 IST Friday
    const p = istParts(utc("2026-07-09T20:00:00Z"));
    expect(p.day).toBe(5);
    expect(p.minutes).toBe(90);
    expect(p.isoDate).toBe("2026-07-10");
  });
});

describe("isMarketOpen", () => {
  it("is open during the trading session on a weekday", () => {
    expect(isMarketOpen(utc("2026-07-09T03:45:00Z"))).toBe(true); // 09:15 IST open
    expect(isMarketOpen(utc("2026-07-09T06:30:00Z"))).toBe(true); // midday
    expect(isMarketOpen(utc("2026-07-09T09:59:00Z"))).toBe(true); // 15:29 IST
  });

  it("is closed outside session hours", () => {
    expect(isMarketOpen(utc("2026-07-09T03:44:00Z"))).toBe(false); // 09:14 IST
    expect(isMarketOpen(utc("2026-07-09T10:00:00Z"))).toBe(false); // 15:30 IST close
    expect(isMarketOpen(utc("2026-07-09T20:00:00Z"))).toBe(false); // night
  });

  it("is closed on weekends", () => {
    expect(isMarketOpen(utc("2026-07-11T06:30:00Z"))).toBe(false); // Saturday
    expect(isMarketOpen(utc("2026-07-12T06:30:00Z"))).toBe(false); // Sunday
  });

  it("is closed on configured holidays (IST date)", () => {
    expect(isMarketOpen(utc("2026-07-09T06:30:00Z"), ["2026-07-09"])).toBe(false);
    expect(isMarketOpen(utc("2026-07-09T06:30:00Z"), ["2026-07-10"])).toBe(true);
  });
});

describe("isMarketLive", () => {
  it("extends past the close by the grace window to capture closing prices", () => {
    expect(isMarketLive(utc("2026-07-09T10:05:00Z"))).toBe(true); // 15:35 IST
    expect(isMarketOpen(utc("2026-07-09T10:05:00Z"))).toBe(false);
    expect(isMarketLive(utc("2026-07-09T10:15:00Z"))).toBe(false); // 15:45 IST
  });

  it("still respects weekends and holidays", () => {
    expect(isMarketLive(utc("2026-07-11T06:30:00Z"))).toBe(false);
    expect(isMarketLive(utc("2026-07-09T06:30:00Z"), ["2026-07-09"])).toBe(false);
  });
});
