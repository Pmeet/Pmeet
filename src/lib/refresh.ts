import { config } from "./config";
import { fetchAmfiNav, fetchSchemeHistory } from "./sources/amfi";
import { fetchNseIndices } from "./sources/nse";
import { computeReturns, mergeNavIntoFunds } from "./transforms/amfi";
import { mergeStocks } from "./transforms/nse";
import {
  getFunds,
  getStocks,
  recordAudit,
  saveFunds,
  saveRawSnapshot,
  saveStocks,
} from "./store";

export interface RefreshResult {
  source: string;
  ok: boolean;
  recordsUpserted: number;
  message: string;
}

async function audited(
  source: string,
  work: () => Promise<{ count: number; message: string }>
): Promise<RefreshResult> {
  const startedAt = new Date().toISOString();
  try {
    const { count, message } = await work();
    const result = { source, ok: true, recordsUpserted: count, message };
    await recordAudit({ ...result, startedAt, finishedAt: new Date().toISOString() });
    return result;
  } catch (e) {
    const message = (e as Error).message || "unknown error";
    const result = { source, ok: false, recordsUpserted: 0, message };
    await recordAudit({ ...result, startedAt, finishedAt: new Date().toISOString() });
    return result;
  }
}

/** Pull AMFI's NAV dump and merge into the fund universe. */
export async function refreshFunds(): Promise<RefreshResult> {
  return audited("amfi", async () => {
    const rows = await fetchAmfiNav();
    await saveRawSnapshot("amfi", JSON.stringify(rows.slice(0, 5000)));
    const existing = await getFunds();
    const merged = mergeNavIntoFunds(existing, rows, new Date().toISOString());
    await saveFunds(merged);
    return { count: merged.length, message: `parsed ${rows.length} AMFI rows` };
  });
}

/** Pull configured NSE indices and merge into the stock universe. */
export async function refreshStocks(): Promise<RefreshResult> {
  return audited("nse", async () => {
    const { stocks, errors } = await fetchNseIndices();
    if (stocks.length === 0) {
      throw new Error(`no NSE data fetched: ${errors.join("; ") || "unknown"}`);
    }
    await saveRawSnapshot("nse", JSON.stringify(stocks));
    const existing = await getStocks();
    const merged = mergeStocks(existing, stocks);
    await saveStocks(merged);
    const note = errors.length ? ` (partial: ${errors.join("; ")})` : "";
    return { count: merged.length, message: `fetched ${stocks.length} rows${note}` };
  });
}

/**
 * Enrich fund returns (1Y/3Y/5Y) from the configured free NAV-history API.
 * Only touches the largest schemes per call to respect rate limits; run it
 * on a schedule and coverage accumulates.
 */
export async function refreshFundReturns(limit = 50): Promise<RefreshResult> {
  return audited("mf-history", async () => {
    if (!config.mfHistoryUrl) {
      return { count: 0, message: "MF_HISTORY_URL not configured; skipped" };
    }
    const funds = await getFunds();
    // Prioritise growth-plan schemes missing returns, largest AUM first.
    const targets = funds
      .filter((f) => f.returns1y == null && /growth/i.test(f.schemeName))
      .sort((a, b) => (b.aumCr ?? 0) - (a.aumCr ?? 0))
      .slice(0, limit);
    let updated = 0;
    for (const fund of targets) {
      const history = await fetchSchemeHistory(fund.schemeCode);
      if (!history) continue;
      const returns = computeReturns(history);
      Object.assign(fund, {
        returns1y: returns.returns1y ?? fund.returns1y,
        returns3y: returns.returns3y ?? fund.returns3y,
        returns5y: returns.returns5y ?? fund.returns5y,
        launchDate: fund.launchDate ?? history[history.length - 1]?.date ?? null,
        lastUpdated: new Date().toISOString(),
      });
      updated++;
      await new Promise((r) => setTimeout(r, 250)); // stay polite
    }
    if (updated > 0) await saveFunds(funds);
    return { count: updated, message: `enriched ${updated}/${targets.length} schemes` };
  });
}

export async function refreshAll(): Promise<RefreshResult[]> {
  const results: RefreshResult[] = [];
  results.push(await refreshFunds());
  results.push(await refreshStocks());
  results.push(await refreshFundReturns());
  return results;
}
