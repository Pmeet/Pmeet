import { config } from "../config";
import { normalizeIndexPayload, type NseIndexPayload } from "../transforms/nse";
import type { Stock } from "../types";

/**
 * NSE's public JSON APIs sit behind a cookie handshake: hitting an API URL
 * cold returns 401/403, but visiting the homepage first issues cookies that
 * make subsequent API calls work. This fetcher performs that handshake once
 * per refresh and reuses the cookies for every index.
 */

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.nseindia.com/",
};

async function getSessionCookies(): Promise<string> {
  const res = await fetch(config.nseHomeUrl, {
    headers: { ...BROWSER_HEADERS, Accept: "text/html" },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
    redirect: "follow",
  });
  const cookies = res.headers.getSetCookie?.() ?? [];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

export interface NseFetchResult {
  stocks: Stock[];
  /** Per-index errors; a partial refresh is still useful. */
  errors: string[];
}

export async function fetchNseIndices(
  indices: string[] = config.nseIndices
): Promise<NseFetchResult> {
  const now = new Date().toISOString();
  const errors: string[] = [];
  let cookie = "";
  try {
    cookie = await getSessionCookies();
  } catch (e) {
    errors.push(`NSE cookie handshake failed: ${(e as Error).message}`);
  }

  const all: Stock[] = [];
  for (const index of indices) {
    const url = config.nseIndexUrl.replace("{INDEX}", encodeURIComponent(index));
    try {
      const res = await fetch(url, {
        headers: cookie ? { ...BROWSER_HEADERS, Cookie: cookie } : BROWSER_HEADERS,
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        errors.push(`NSE blocked/rate-limited "${index}" (HTTP ${res.status})`);
        continue;
      }
      if (!res.ok) {
        errors.push(`NSE fetch for "${index}" failed: HTTP ${res.status}`);
        continue;
      }
      const payload = (await res.json()) as NseIndexPayload;
      const stocks = normalizeIndexPayload(payload, index, now);
      if (stocks.length === 0) {
        errors.push(`NSE payload for "${index}" contained no constituents`);
        continue;
      }
      all.push(...stocks);
    } catch (e) {
      errors.push(`NSE fetch for "${index}" errored: ${(e as Error).message}`);
    }
    // Small delay between index calls to stay polite with the source.
    await new Promise((r) => setTimeout(r, 400));
  }
  return { stocks: all, errors };
}
