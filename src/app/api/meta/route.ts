import { NextResponse } from "next/server";
import { getFunds, getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/meta — distinct filter values for UI dropdowns. */
export async function GET() {
  try {
    const [stocks, funds] = await Promise.all([getStocks(), getFunds()]);
    const uniq = (values: string[]) =>
      [...new Set(values.filter((v) => v && v !== "Unknown"))].sort();
    return NextResponse.json(
      {
        sectors: uniq(stocks.map((s) => s.sector)),
        indices: uniq(stocks.flatMap((s) => s.indices)),
        categories: uniq(funds.map((f) => f.category)),
        subCategories: uniq(funds.map((f) => f.subCategory)),
        amcs: uniq(funds.map((f) => f.amc)),
        counts: { stocks: stocks.length, funds: funds.length },
      },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200" } }
    );
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to load metadata", detail: (e as Error).message },
      { status: 500 }
    );
  }
}
