"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SearchHit } from "@/lib/types";

/** Debounced unified search across stocks and funds with a results dropdown. */
export default function SearchBar({ autoFocus = false }: { autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: ctrl.signal,
        });
        const json = await res.json();
        setHits(json.hits ?? []);
        setOpen(true);
      } catch {
        /* aborted or offline — keep previous hits */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const go = (hit: SearchHit) => {
    setOpen(false);
    setQ("");
    router.push(hit.kind === "stock" ? `/stock/${hit.id}` : `/fund/${hit.id}`);
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-xl">
      <input
        type="search"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => hits.length > 0 && setOpen(true)}
        placeholder="Search stocks, funds, AMCs, sectors… (e.g. HDFC, IT, small cap)"
        className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-emerald-900"
      />
      {open && (
        <div className="absolute z-50 mt-1 max-h-96 w-full overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          {loading && <div className="px-4 py-3 text-sm text-zinc-500">Searching…</div>}
          {!loading && hits.length === 0 && (
            <div className="px-4 py-3 text-sm text-zinc-500">No matches for “{q}”.</div>
          )}
          {hits.map((hit) => (
            <button
              key={`${hit.kind}:${hit.id}`}
              onClick={() => go(hit)}
              className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <span
                className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  hit.kind === "stock"
                    ? "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                    : "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                }`}
              >
                {hit.kind}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{hit.title}</span>
                <span className="block truncate text-xs text-zinc-500">{hit.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
