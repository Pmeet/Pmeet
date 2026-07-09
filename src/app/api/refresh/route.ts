import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { refreshAll, refreshFundReturns, refreshFunds, refreshStocks } from "@/lib/refresh";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // Vercel: allow long-running refresh

function authorized(req: NextRequest): boolean {
  if (!config.cronSecret) return process.env.NODE_ENV !== "production";
  return req.headers.get("authorization") === `Bearer ${config.cronSecret}`;
}

/**
 * GET/POST /api/refresh?source=all|amfi|nse|returns
 * Protected by CRON_SECRET (Vercel Cron sends it automatically).
 * Every run is written to the refresh audit log.
 */
export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const source = req.nextUrl.searchParams.get("source") ?? "all";
  try {
    const results =
      source === "amfi"
        ? [await refreshFunds()]
        : source === "nse"
          ? [await refreshStocks()]
          : source === "returns"
            ? [await refreshFundReturns()]
            : await refreshAll();
    const ok = results.every((r) => r.ok);
    return NextResponse.json({ ok, results }, { status: ok ? 200 : 207 });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 500 }
    );
  }
}

export const POST = GET;
