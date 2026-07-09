import { NextRequest, NextResponse } from "next/server";
import { queryFunds } from "@/lib/query";
import { getFunds } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/funds?q=&category=&subCategory=&amc=&risk=&minAum=&minReturn1y=
 *               &sort=-returns1y&page=1&pageSize=20
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const numParam = (name: string): number | undefined => {
    const v = p.get(name);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  try {
    const funds = await getFunds();
    const result = queryFunds(funds, {
      q: p.get("q") ?? undefined,
      category: p.get("category") ?? undefined,
      subCategory: p.get("subCategory") ?? undefined,
      amc: p.get("amc") ?? undefined,
      risk: p.get("risk") ?? undefined,
      minAum: numParam("minAum"),
      maxAum: numParam("maxAum"),
      minReturn1y: numParam("minReturn1y"),
      sort: p.get("sort") ?? undefined,
      page: numParam("page"),
      pageSize: numParam("pageSize"),
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to load funds", detail: (e as Error).message },
      { status: 500 }
    );
  }
}
