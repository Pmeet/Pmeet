import { config } from "../config";
import { parseNavAll, type AmfiRow } from "../transforms/amfi";

/** Fetch and parse AMFI's daily NAV dump. Throws with a descriptive message. */
export async function fetchAmfiNav(): Promise<AmfiRow[]> {
  const res = await fetch(config.amfiNavUrl, {
    headers: { "User-Agent": "india-invest-research/0.1 (open-source screener)" },
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`AMFI NAV fetch failed: HTTP ${res.status} from ${config.amfiNavUrl}`);
  }
  const text = await res.text();
  const rows = parseNavAll(text);
  if (rows.length === 0) {
    throw new Error("AMFI NAV parse produced 0 rows — source format may have changed");
  }
  return rows;
}

export interface MfHistoryEntry {
  date: string; // ISO
  nav: number;
}

/**
 * Fetch per-scheme NAV history from the configured free history API
 * (mfapi.in-compatible: { data: [{ date: "DD-MM-YYYY", nav: "12.34" }] }).
 * Returns null (rather than throwing) on any failure so a single bad scheme
 * never aborts a whole refresh.
 */
export async function fetchSchemeHistory(schemeCode: string): Promise<MfHistoryEntry[] | null> {
  if (!config.mfHistoryUrl) return null;
  const url = config.mfHistoryUrl.replace("{CODE}", encodeURIComponent(schemeCode));
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { date?: string; nav?: string }[] };
    if (!Array.isArray(json.data)) return null;
    const out: MfHistoryEntry[] = [];
    for (const row of json.data) {
      const nav = Number.parseFloat(row.nav ?? "");
      const m = (row.date ?? "").match(/^(\d{2})-(\d{2})-(\d{4})$/); // DD-MM-YYYY
      if (!m || !Number.isFinite(nav)) continue;
      out.push({ date: `${m[3]}-${m[2]}-${m[1]}`, nav });
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}
