import { NextRequest, NextResponse } from "next/server";
import { getFunds, getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/compare?ids=stock:RELIANCE,fund:120465
 * Returns 2–5 assets, preserving request order. Unknown ids are reported,
 * not silently dropped.
 */
export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (raw.length < 2 || raw.length > 5) {
    return NextResponse.json(
      { error: "Provide 2 to 5 ids, e.g. ids=stock:RELIANCE,fund:120465" },
      { status: 400 }
    );
  }
  try {
    const [stocks, funds] = await Promise.all([getStocks(), getFunds()]);
    const stockBySymbol = new Map(stocks.map((s) => [s.symbol.toUpperCase(), s]));
    const fundByCode = new Map(funds.map((f) => [f.schemeCode, f]));

    const items = [];
    const missing: string[] = [];
    for (const id of raw) {
      const [kind, key] = id.includes(":") ? id.split(":", 2) : ["", id];
      if (kind === "stock") {
        const s = stockBySymbol.get(key.toUpperCase());
        if (s) items.push({ kind: "stock", asset: s });
        else missing.push(id);
      } else if (kind === "fund") {
        const f = fundByCode.get(key);
        if (f) items.push({ kind: "fund", asset: f });
        else missing.push(id);
      } else {
        missing.push(id);
      }
    }
    return NextResponse.json({ items, missing });
  } catch (e) {
    return NextResponse.json(
      { error: "Compare failed", detail: (e as Error).message },
      { status: 500 }
    );
  }
}
