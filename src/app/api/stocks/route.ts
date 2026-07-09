import { after, NextRequest, NextResponse } from "next/server";
import { refreshStocksIfStale } from "@/lib/live";
import { queryStocks } from "@/lib/query";
import { getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/stocks?q=&sector=&cap=&index=&sort=-changePct&page=1&pageSize=20
 *
 * During market hours, stale data triggers a background NSE refresh after
 * the response is sent; the next poll picks up the new quotes.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  after(() => refreshStocksIfStale());
  try {
    const stocks = await getStocks();
    const result = queryStocks(stocks, {
      q: p.get("q") ?? undefined,
      sector: p.get("sector") ?? undefined,
      cap: p.get("cap") ?? undefined,
      index: p.get("index") ?? undefined,
      sort: p.get("sort") ?? undefined,
      page: p.get("page") ? Number(p.get("page")) : undefined,
      pageSize: p.get("pageSize") ? Number(p.get("pageSize")) : undefined,
    });
    return NextResponse.json(result, {
      // Short CDN cache so 60-second client polling sees fresh quotes.
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" },
    });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to load stocks", detail: (e as Error).message },
      { status: 500 }
    );
  }
}
