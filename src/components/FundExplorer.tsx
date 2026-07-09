"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { changeColor, formatCrore, formatInr, formatPct } from "@/lib/format";
import type { Fund, Paged } from "@/lib/types";
import { MetricLabel } from "./Metric";
import Pager from "./Pager";
import WatchButton from "./WatchButton";

interface Meta {
  categories: string[];
  subCategories: string[];
  amcs: string[];
}

const RISKS = ["", "Low", "Low to Moderate", "Moderate", "Moderately High", "High", "Very High"];

const SORTS = [
  { value: "-returns1y", label: "1Y return: best first" },
  { value: "-returns3y", label: "3Y return: best first" },
  { value: "-returns5y", label: "5Y return: best first" },
  { value: "-aumCr", label: "AUM: largest first" },
  { value: "aumCr", label: "AUM: smallest first" },
  { value: "schemeName", label: "Name A–Z" },
];

export default function FundExplorer() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [amc, setAmc] = useState("");
  const [risk, setRisk] = useState("");
  const [minAum, setMinAum] = useState("");
  const [minReturn1y, setMinReturn1y] = useState("");
  const [sort, setSort] = useState("-returns1y");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<Fund> | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then(setMeta)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ sort, page: String(page), pageSize: "20" });
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (amc) params.set("amc", amc);
    if (risk) params.set("risk", risk);
    if (minAum) params.set("minAum", minAum);
    if (minReturn1y) params.set("minReturn1y", minReturn1y);
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/funds?${params}`, { signal: ctrl.signal })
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
  }, [q, category, amc, risk, minAum, minReturn1y, sort, page]);

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  const selectCls =
    "shrink-0 rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => resetPage(setQ)(e.target.value)}
        placeholder="Filter by scheme, AMC, sub-category…"
        className="mb-2 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <select value={category} onChange={(e) => resetPage(setCategory)(e.target.value)} className={selectCls}>
          <option value="">All categories</option>
          {meta?.categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={amc} onChange={(e) => resetPage(setAmc)(e.target.value)} className={selectCls}>
          <option value="">All AMCs</option>
          {meta?.amcs.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select value={risk} onChange={(e) => resetPage(setRisk)(e.target.value)} className={selectCls}>
          {RISKS.map((r) => (
            <option key={r} value={r}>{r || "All risk levels"}</option>
          ))}
        </select>
        <select
          value={minAum}
          onChange={(e) => resetPage(setMinAum)(e.target.value)}
          className={selectCls}
          aria-label="Minimum AUM"
        >
          <option value="">Any AUM</option>
          <option value="1000">AUM ≥ ₹1,000 Cr</option>
          <option value="10000">AUM ≥ ₹10,000 Cr</option>
          <option value="50000">AUM ≥ ₹50,000 Cr</option>
        </select>
        <select
          value={minReturn1y}
          onChange={(e) => resetPage(setMinReturn1y)(e.target.value)}
          className={selectCls}
          aria-label="Minimum 1Y return"
        >
          <option value="">Any 1Y return</option>
          <option value="8">1Y ≥ 8%</option>
          <option value="12">1Y ≥ 12%</option>
          <option value="18">1Y ≥ 18%</option>
        </select>
        <select value={sort} onChange={(e) => resetPage(setSort)(e.target.value)} className={selectCls}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300">
          Could not load funds: {error}
        </div>
      )}

      {!data && !error && <p className="py-8 text-center text-sm text-zinc-500">Loading…</p>}
      {data?.items.length === 0 && (
        <p className="py-8 text-center text-sm text-zinc-500">No funds match these filters.</p>
      )}

      {/* Mobile: card list — key metrics visible without horizontal scroll */}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 md:hidden dark:divide-zinc-800 dark:border-zinc-800">
          {data.items.map((f) => (
            <li key={f.schemeCode} className="flex items-center gap-2 px-3 py-3">
              <Link href={`/fund/${f.schemeCode}`} className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium leading-snug">{f.schemeName}</p>
                <p className="mt-0.5 truncate text-xs text-zinc-500">
                  {f.subCategory} · {formatCrore(f.aumCr)}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                  NAV {formatInr(f.nav)} · {f.risk}
                </p>
              </Link>
              <Link href={`/fund/${f.schemeCode}`} className="shrink-0 text-right">
                <p className={`text-sm font-semibold ${changeColor(f.returns1y)}`}>
                  {formatPct(f.returns1y, false)}
                </p>
                <p className="text-[11px] text-zinc-400">1Y return</p>
                <p className={`mt-0.5 text-xs ${changeColor(f.returns3y)}`}>
                  {formatPct(f.returns3y, false)} <span className="text-zinc-400">3Y</span>
                </p>
              </Link>
              <WatchButton compact kind="fund" id={f.schemeCode} title={f.schemeName} subtitle={`${f.amc} · ${f.subCategory}`} />
            </li>
          ))}
        </ul>
      )}

      {/* Desktop: full table */}
      {data && data.items.length > 0 && (
        <div className="hidden overflow-x-auto rounded-lg border border-zinc-200 md:block dark:border-zinc-800">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-zinc-100 text-left text-xs uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-3 py-2.5">Scheme</th>
                <th className="px-3 py-2.5"><MetricLabel k="category">Category</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="nav">NAV</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="aumCr">AUM</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="returns1y">1Y</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="returns3y">3Y</MetricLabel></th>
                <th className="px-3 py-2.5 text-right"><MetricLabel k="returns5y">5Y</MetricLabel></th>
                <th className="px-3 py-2.5"><MetricLabel k="risk">Risk</MetricLabel></th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.items.map((f) => (
                <tr key={f.schemeCode} className="border-t border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
                  <td className="px-3 py-2.5">
                    <Link href={`/fund/${f.schemeCode}`} className="block">
                      <span className="block max-w-64 truncate font-medium">{f.schemeName}</span>
                      <span className="block text-xs text-zinc-500">{f.amc}</span>
                    </Link>
                  </td>
                  <td className="max-w-36 truncate px-3 py-2.5 text-zinc-600 dark:text-zinc-400">{f.subCategory}</td>
                  <td className="px-3 py-2.5 text-right font-medium">{formatInr(f.nav)}</td>
                  <td className="px-3 py-2.5 text-right text-zinc-600 dark:text-zinc-400">{formatCrore(f.aumCr)}</td>
                  <td className={`px-3 py-2.5 text-right font-medium ${changeColor(f.returns1y)}`}>{formatPct(f.returns1y, false)}</td>
                  <td className={`px-3 py-2.5 text-right ${changeColor(f.returns3y)}`}>{formatPct(f.returns3y, false)}</td>
                  <td className={`px-3 py-2.5 text-right ${changeColor(f.returns5y)}`}>{formatPct(f.returns5y, false)}</td>
                  <td className="px-3 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">{f.risk}</td>
                  <td className="px-2 py-2.5 text-right">
                    <WatchButton compact kind="fund" id={f.schemeCode} title={f.schemeName} subtitle={`${f.amc} · ${f.subCategory}`} />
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
