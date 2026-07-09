import { NextResponse } from "next/server";
import { getAudits } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/audits — recent data-refresh audit log entries. */
export async function GET() {
  try {
    const audits = await getAudits(50);
    return NextResponse.json({ audits });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to load audit log", detail: (e as Error).message },
      { status: 500 }
    );
  }
}
