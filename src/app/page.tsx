import Link from "next/link";
import { after } from "next/server";
import AutoRefresh from "@/components/AutoRefresh";
import LiveIndicator from "@/components/LiveIndicator";
import SearchBar from "@/components/SearchBar";
import { changeColor, formatCrore, formatInr, formatPct } from "@/lib/format";
import { refreshStocksIfStale } from "@/lib/live";
import { getFunds, getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  after(() => refreshStocksIfStale());
  const [stocks, funds] = await Promise.all([getStocks(), getFunds()]);

  const movers = [...stocks]
    .filter((s) => s.changePct != null)
    .sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0));
  const gainers = movers.slice(0, 5);
  const losers = movers.slice(-5).reverse();
  const topFunds = [...funds]
    .filter((f) => f.returns1y != null)
    .sort((a, b) => (b.returns1y ?? 0) - (a.returns1y ?? 0))
    .slice(0, 5);
  const sectors = [...new Set(stocks.map((s) => s.sector))].filter((s) => s !== "Unknown");
  const newestUpdate = stocks.reduce<string | null>(
    (max, s) => (max === null || s.lastUpdated > max ? s.lastUpdated : max),
    null
  );

  return (
    <div>
      <AutoRefresh />
      <section className="py-8 text-center sm:py-12">
        <h1 className="mb-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Research Indian stocks & mutual funds, free.
        </h1>
        <p className="mx-auto mb-6 max-w-xl text-zinc-500">
          Discover, filter, and compare {stocks.length.toLocaleString("en-IN")} stocks and{" "}
          {funds.length.toLocaleString("en-IN")} fund schemes — built on open AMFI and NSE data,
          no paywall.
        </p>
        <div className="flex justify-center">
          <SearchBar />
        </div>
      </section>

      <div className="mb-2 flex justify-end">
        <LiveIndicator lastUpdated={newestUpdate} />
      </div>
      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MoverCard title="Top gainers today" items={gainers.map((s) => ({
          href: `/stock/${s.symbol}`, label: s.symbol, sub: s.sector,
          value: formatInr(s.price), delta: s.changePct,
        }))} />
        <MoverCard title="Top losers today" items={losers.map((s) => ({
          href: `/stock/${s.symbol}`, label: s.symbol, sub: s.sector,
          value: formatInr(s.price), delta: s.changePct,
        }))} />
        <MoverCard title="Best 1Y fund returns" items={topFunds.map((f) => ({
          href: `/fund/${f.schemeCode}`, label: f.schemeName, sub: `${f.subCategory} · ${formatCrore(f.aumCr)}`,
          value: formatPct(f.returns1y, false), delta: f.returns1y,
        }))} />
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Browse by sector
        </h2>
        <div className="flex flex-wrap gap-2">
          {sectors.map((s) => (
            <Link
              key={s}
              href={`/stocks?sector=${encodeURIComponent(s)}`}
              className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm hover:border-emerald-500 hover:text-emerald-600 dark:border-zinc-700"
            >
              {s}
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link href="/stocks" className="rounded-lg border border-zinc-200 p-5 hover:border-emerald-500 dark:border-zinc-800">
          <h3 className="mb-1 font-semibold">📈 Explore stocks →</h3>
          <p className="text-sm text-zinc-500">Filter by sector, market cap, and index. Sort by gains, volume, or valuation.</p>
        </Link>
        <Link href="/funds" className="rounded-lg border border-zinc-200 p-5 hover:border-emerald-500 dark:border-zinc-800">
          <h3 className="mb-1 font-semibold">🪙 Explore mutual funds →</h3>
          <p className="text-sm text-zinc-500">Filter by category, AMC, AUM, risk, and returns. Every metric explained in plain language.</p>
        </Link>
      </section>
    </div>
  );
}

function MoverCard({
  title,
  items,
}: {
  title: string;
  items: { href: string; label: string; sub: string; value: string; delta: number | null }[];
}) {
  return (
    // min-w-0 lets the card shrink below its truncated (nowrap) content,
    // otherwise long fund names force the grid column past the phone viewport.
    <div className="min-w-0 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
      {items.length === 0 && <p className="text-sm text-zinc-500">No data yet.</p>}
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item.href + item.label} className="min-w-0">
            <Link href={item.href} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{item.label}</span>
                <span className="block truncate text-xs text-zinc-500">{item.sub}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-medium">{item.value}</span>
                <span className={`block text-xs ${changeColor(item.delta)}`}>{formatPct(item.delta)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
