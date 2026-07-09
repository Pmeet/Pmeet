import { NextRequest, NextResponse } from "next/server";
import { unifiedSearch } from "@/lib/query";
import { getFunds, getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/search?q=hdfc&limit=20 — unified search across stocks and funds. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? 20);
  if (q.trim().length < 2) {
    return NextResponse.json({ hits: [] });
  }
  try {
    const [stocks, funds] = await Promise.all([getStocks(), getFunds()]);
    const hits = unifiedSearch(stocks, funds, q, Math.min(limit, 50));
    return NextResponse.json(
      { hits },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch (e) {
    return NextResponse.json(
      { error: "Search failed", detail: (e as Error).message },
      { status: 500 }
    );
  }
}
