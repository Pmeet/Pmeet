"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { changeColor, formatInr, formatPct, formatVolume } from "@/lib/format";
import { isMarketOpen } from "@/lib/market";
import type { Paged, Stock } from "@/lib/types";
import LiveIndicator from "./LiveIndicator";
import { MetricLabel } from "./Metric";
import Pager from "./Pager";
import WatchButton from "./WatchButton";

interface Meta {
  sectors: string[];
  indices: string[];
}

const CAPS = [
  { value: "", label: "All caps" },
  { value: "large", label: "Large cap" },
  { value: "mid", label: "Mid cap" },
  { value: "small", label: "Small cap" },
];

const SORTS = [
  { value: "-changePct", label: "Top gainers" },
  { value: "changePct", label: "Top losers" },
  { value: "-volume", label: "Most traded" },
  { value: "-price", label: "Price: high to low" },
  { value: "pe", label: "P/E: low to high" },
  { value: "symbol", label: "Symbol A–Z" },
];

export default function StockExplorer() {
  const initial = useSearchParams();
  const [q, setQ] = useState(initial.get("q") ?? "");
  const [sector, setSector] = useState(initial.get("sector") ?? "");
  const [cap, setCap] = useState(initial.get("cap") ?? "");
  const [index, setIndex] = useState(initial.get("index") ?? "");
  const [sort, setSort] = useState("-changePct");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Stock> | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then(setMeta)
      .catch(() => {});
  }, []);

  // Poll for fresh quotes every minute while the market is open and the tab
  // is visible; each request also lets the server refresh from NSE if stale.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && isMarketOpen()) {
        setTick((t) => t + 1);
      }
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ sort, page: String(page), pageSize: "20" });
    if (q) params.set("q", q);
    if (sector) params.set("sector", sector);
    if (cap) params.set("cap", cap);
    if (index) params.set("index", index);
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/stocks?${params}`, { signal: ctrl.signal })
        .then(async (r) => {
          if (!r.ok) throw new Error((await r.json()).error ?? `HTTP ${r.status}`);
          return r.json();
        })
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e) => {
          if ((e as Error).name !== "AbortError") setError((e as Error).message);
        });
    }, q ? 250 : 0);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, sector, cap, index, sort, page, tick]);

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const newestUpdate =
    data?.items.reduce<string | null>(
      (max, s) => (max === null || s.lastUpdated > max ? s.lastUpdated : max),
      null
    ) ?? null;

  const selectCls =
    "shrink-0 rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => resetPage(setQ)(e.target.value)}
        placeholder="Filter by name, symbol, sector…"
        className="mb-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <select value={sector} onChange={(e) => resetPage(setSector)(e.target.value)} className={selectCls}>
          <option value="">All sectors</option>
          {meta?.sectors.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={cap} onChange={(e) => resetPage(setCap)(e.target.value)} className={selectCls}>
          {CAPS.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select value={index} onChange={(e) => resetPage(setIndex)(e.target.value)} className={selectCls}>
          <option value="">All indices</option>
          {meta?.indices.map((i) => (
            <option key={i} value={i}>{i}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => resetPage(setSort)(e.target.value)} className={selectCls}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300">
          Could not load stocks: {error}
        </div>
      )}

      {!data && !error && <p className="py-8 text-center text-sm text-zinc-500">Loading…</p>}
      {data && data.items.length > 0 && (
        <div className="mb-2 flex justify-end">
          <LiveIndicator lastUpdated={newestUpdate} />
        </div>
      )}
      {data?.items.length === 0 && (
        <p className="py-8 text-center text-sm text-zinc-500">No stocks match these filters.</p>
      )}

      {/* Mobile: card list — everything visible, no horizontal scroll */}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 md:hidden dark:divide-zinc-800 dark:border-zinc-800">
          {data.items.map((s) => (
            <li key={s.symbol} className="flex items-center gap-2 px-3 py-3">
              <Link href={`/stock/${s.symbol}`} className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="truncate text-sm font-semibold">{s.symbol}</span>
                  <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-zinc-500 dark:bg-zinc-800">
                    {s.capBucket}
                  </span>
                </div>
                <p className="truncate text-xs text-zinc-500">{s.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                  {s.sector} · Vol {formatVolume(s.volume)} · P/E {s.pe?.toFixed(1) ?? "—"}
                </p>
              </Link>
              <Link href={`/stock/${s.symbol}`} className="shrink-0 text-right">
                <p className="text-sm font-semibold">{formatInr(s.price)}</p>
                <p className={`text-xs font-medium ${changeColor(s.changePct)}`}>
                  {formatPct(s.changePct)}
                </p>
              </Link>
              <WatchButton compact kind="stock" id={s.symbol} title={`${s.symbol} · ${s.name}`} subtitle={s.sector} />
            </li>
          ))}
        </ul>
      )}

      {/* Desktop: full table */}
      {data && data.items.length > 0 && (
        <div className="hidden overflow-x-auto rounded-lg border border-zinc-200 md:block dark:border-zinc-800">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-zinc-100 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-3 py-2.5">Stock</th>
                <th className="px-3 py-2.5"><MetricLabel k="sector">Sector</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="price">Price</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="changePct">Change</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="volume">Volume</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="pe">P/E</MetricLabel></th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.symbol} className="border-t border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
                  <td className="px-3 py-2.5">
                    <Link href={`/stock/${s.symbol}`} className="block">
                      <span className="font-semibold">{s.symbol}</span>
                      <span className="block max-w-56 truncate text-xs text-zinc-500">{s.name}</span>
                    </Link>
                  </td>
                  <td className="max-w-40 truncate px-3 py-2.5 text-zinc-600 dark:text-zinc-400">{s.sector}</td>
                  <td className="px-3 py-2.5 text-right font-medium">{formatInr(s.price)}</td>
                  <td className={`px-3 py-2.5 text-right font-medium ${changeColor(s.changePct)}`}>
                    {formatPct(s.changePct)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-zinc-600 dark:text-zinc-400">{formatVolume(s.volume)}</td>
                  <td className="px-3 py-2.5 text-right text-zinc-600 dark:text-zinc-400">{s.pe?.toFixed(1) ?? "—"}</td>
                  <td className="px-2 py-2.5 text-right">
                    <WatchButton compact kind="stock" id={s.symbol} title={`${s.symbol} · ${s.name}`} subtitle={s.sector} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
    </div>
  );
}
