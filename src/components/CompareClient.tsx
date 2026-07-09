"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { changeColor, formatCrore, formatDate, formatInr, formatPct, formatVolume } from "@/lib/format";
import type { Fund, SearchHit, Stock } from "@/lib/types";
import { MetricLabel } from "./Metric";

type CompareItem = { kind: "stock"; asset: Stock } | { kind: "fund"; asset: Fund };

/**
 * Side-by-side comparison of 2–5 assets. Selection lives in the URL (?ids=)
 * so comparisons are shareable links.
 */
export default function CompareClient() {
  const router = useRouter();
  const params = useSearchParams();
  const ids = (params.get("ids") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  const [items, setItems] = useState<CompareItem[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);

  useEffect(() => {
    if (ids.length < 2) {
      setItems([]);
      setMissing([]);
      return;
    }
    fetch(`/api/compare?ids=${encodeURIComponent(ids.join(","))}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? `HTTP ${r.status}`);
        return json;
      })
      .then((json) => {
        setItems(json.items ?? []);
        setMissing(json.missing ?? []);
        setError("");
      })
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}&limit=8`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((json) => setHits(json.hits ?? []))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const setIds = (next: string[]) => {
    router.replace(next.length ? `/compare?ids=${next.join(",")}` : "/compare");
  };
  const add = (hit: SearchHit) => {
    const id = `${hit.kind}:${hit.id}`;
    if (ids.includes(id) || ids.length >= 5) return;
    setQ("");
    setHits([]);
    setIds([...ids, id]);
  };
  const remove = (id: string) => setIds(ids.filter((x) => x !== id));

  const stocks = items.filter((i): i is { kind: "stock"; asset: Stock } => i.kind === "stock");
  const funds = items.filter((i): i is { kind: "fund"; asset: Fund } => i.kind === "fund");
  const mixed = stocks.length > 0 && funds.length > 0;

  return (
    <div>
      <div className="relative mb-4 max-w-xl">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={ids.length >= 5 ? "Maximum 5 assets" : "Add a stock or fund to compare…"}
          disabled={ids.length >= 5}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        {hits.length > 0 && (
          <div className="absolute z-40 mt-1 w-full rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
            {hits.map((hit) => (
              <button
                key={`${hit.kind}:${hit.id}`}
                onClick={() => add(hit)}
                className="block w-full truncate px-4 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <span className="mr-2 text-[10px] font-bold uppercase text-zinc-400">{hit.kind}</span>
                {hit.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {ids.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {ids.map((id) => (
            <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-zinc-200 px-3 py-1 text-xs font-medium dark:bg-zinc-800">
              {id}
              <button onClick={() => remove(id)} aria-label={`Remove ${id}`} className="text-zinc-500 hover:text-rose-600">✕</button>
            </span>
          ))}
        </div>
      )}

      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      {missing.length > 0 && (
        <p className="mb-4 text-sm text-amber-600">Not found: {missing.join(", ")}</p>
      )}
      {ids.length < 2 && (
        <p className="text-sm text-zinc-500">
          Add at least two assets to compare. Stocks compare on price metrics; funds on returns,
          AUM, and risk. You can mix both — shared fields are shown per group.
        </p>
      )}
      {mixed && (
        <p className="mb-4 text-sm text-zinc-500">
          You are comparing stocks and funds together — each group has its own table because their
          metrics differ.
        </p>
      )}

      {stocks.length > 0 && (
        <CompareTable
          title="Stocks"
          columns={stocks.map((s) => s.asset.symbol)}
          onRemove={(i) => remove(`stock:${stocks[i].asset.symbol}`)}
          rows={[
            ["Name", "", stocks.map((s) => s.asset.name)],
            ["Sector", "sector", stocks.map((s) => s.asset.sector)],
            ["Market cap", "capBucket", stocks.map((s) => `${s.asset.capBucket} cap`)],
            ["Price", "price", stocks.map((s) => formatInr(s.asset.price))],
            ["Day change", "changePct", stocks.map((s) => formatPct(s.asset.changePct)), stocks.map((s) => s.asset.changePct)],
            ["Volume", "volume", stocks.map((s) => formatVolume(s.asset.volume))],
            ["P/E", "pe", stocks.map((s) => s.asset.pe?.toFixed(1) ?? "—")],
            ["52W high", "yearHigh", stocks.map((s) => formatInr(s.asset.yearHigh))],
            ["52W low", "yearLow", stocks.map((s) => formatInr(s.asset.yearLow))],
            ["Indices", "", stocks.map((s) => s.asset.indices.join(", "))],
          ]}
        />
      )}

      {funds.length > 0 && (
        <CompareTable
          title="Mutual funds"
          columns={funds.map((f) => f.asset.schemeName)}
          onRemove={(i) => remove(`fund:${funds[i].asset.schemeCode}`)}
          rows={[
            ["AMC", "", funds.map((f) => f.asset.amc)],
            ["Category", "category", funds.map((f) => `${f.asset.category} · ${f.asset.subCategory}`)],
            ["NAV", "nav", funds.map((f) => formatInr(f.asset.nav))],
            ["AUM", "aumCr", funds.map((f) => formatCrore(f.asset.aumCr))],
            ["1Y return", "returns1y", funds.map((f) => formatPct(f.asset.returns1y, false)), funds.map((f) => f.asset.returns1y)],
            ["3Y return (ann.)", "returns3y", funds.map((f) => formatPct(f.asset.returns3y, false)), funds.map((f) => f.asset.returns3y)],
            ["5Y return (ann.)", "returns5y", funds.map((f) => formatPct(f.asset.returns5y, false)), funds.map((f) => f.asset.returns5y)],
            ["Risk", "risk", funds.map((f) => f.asset.risk)],
            ["Launched", "launchDate", funds.map((f) => formatDate(f.asset.launchDate))],
          ]}
        />
      )}
    </div>
  );
}

function CompareTable({
  title,
  columns,
  rows,
  onRemove,
}: {
  title: string;
  columns: string[];
  /** [label, glossaryKey, formatted values, optional numeric values for coloring] */
  rows: [string, string, string[], (number | null)[]?][];
  onRemove: (index: number) => void;
}) {
  return (
    <div className="mb-8">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-sm">
          <thead className="bg-zinc-100 dark:bg-zinc-900">
            <tr>
              {/* Sticky metric column keeps horizontal scrolling readable on phones */}
              <th className="sticky left-0 z-10 w-28 bg-zinc-100 px-3 py-2.5 text-left text-xs uppercase text-zinc-500 sm:w-40 dark:bg-zinc-900">
                Metric
              </th>
              {columns.map((c, i) => (
                <th key={i} className="min-w-36 px-3 py-2.5 text-left align-top sm:min-w-44">
                  <span className="block max-w-48 whitespace-normal font-semibold leading-snug">{c}</span>
                  <button onClick={() => onRemove(i)} className="mt-1 text-xs font-normal text-zinc-400 hover:text-rose-600">
                    remove
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, key, values, numeric]) => {
              const nums = numeric?.filter((n): n is number => n != null) ?? [];
              const best = nums.length > 1 ? Math.max(...nums) : null;
              return (
                <tr key={label} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="sticky left-0 z-10 bg-zinc-50 px-3 py-2.5 text-xs text-zinc-500 sm:text-sm dark:bg-zinc-950">
                    {key ? <MetricLabel k={key}>{label}</MetricLabel> : label}
                  </td>
                  {values.map((v, i) => {
                    const isBest = best != null && numeric?.[i] === best;
                    return (
                      <td
                        key={i}
                        className={`px-3 py-2.5 ${numeric ? changeColor(numeric[i] ?? null) : ""} ${isBest ? "font-bold" : ""}`}
                      >
                        {v}{isBest ? " ▲" : ""}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
