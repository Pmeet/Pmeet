import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import AutoRefresh from "@/components/AutoRefresh";
import LiveIndicator from "@/components/LiveIndicator";
import { MetricRow } from "@/components/Metric";
import WatchButton from "@/components/WatchButton";
import { changeColor, formatDate, formatInr, formatPct, formatVolume } from "@/lib/format";
import { refreshStocksIfStale } from "@/lib/live";
import { getStocks } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  after(() => refreshStocksIfStale());
  const stocks = await getStocks();
  const stock = stocks.find((s) => s.symbol.toUpperCase() === decodeURIComponent(symbol).toUpperCase());
  if (!stock) notFound();

  const peers = stocks
    .filter((s) => s.sector === stock.sector && s.symbol !== stock.symbol)
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-2xl">
      <AutoRefresh />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{stock.symbol}</h1>
          <p className="text-zinc-500">{stock.name}</p>
          <p className="mt-1 text-xs text-zinc-400">
            {stock.sector} · {stock.capBucket} cap · {stock.indices.join(", ")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold">{formatInr(stock.price)}</p>
          <p className={`text-sm font-medium ${changeColor(stock.changePct)}`}>
            {formatPct(stock.changePct)} today
          </p>
          <LiveIndicator lastUpdated={stock.lastUpdated} />
        </div>
      </div>

      <div className="mb-6 flex gap-2">
        <WatchButton kind="stock" id={stock.symbol} title={`${stock.symbol} · ${stock.name}`} subtitle={stock.sector} />
        <Link
          href={`/compare?ids=stock:${stock.symbol}`}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium dark:border-zinc-700"
        >
          ⇄ Compare
        </Link>
      </div>

      <dl className="mb-8 rounded-lg border border-zinc-200 px-4 py-1 dark:border-zinc-800">
        <MetricRow k="price" label="Price" value={formatInr(stock.price)} />
        <MetricRow k="changePct" label="Day change" value={<span className={changeColor(stock.changePct)}>{formatPct(stock.changePct)}</span>} />
        <MetricRow k="volume" label="Volume" value={formatVolume(stock.volume)} />
        <MetricRow k="pe" label="P/E ratio" value={stock.pe?.toFixed(1) ?? "—"} />
        <MetricRow k="yearHigh" label="52-week high" value={formatInr(stock.yearHigh)} />
        <MetricRow k="yearLow" label="52-week low" value={formatInr(stock.yearLow)} />
        <MetricRow k="capBucket" label="Market cap bucket" value={`${stock.capBucket} cap`} />
        <MetricRow k="sector" label="Sector" value={stock.sector} />
      </dl>
      <p className="mb-8 text-xs text-zinc-400">Last updated {formatDate(stock.lastUpdated)}. Hover any label for what it means.</p>

      {peers.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Same sector
          </h2>
          <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {peers.map((p) => (
              <li key={p.symbol}>
                <Link href={`/stock/${p.symbol}`} className="flex items-baseline justify-between px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-900">
                  <span className="text-sm font-medium">{p.symbol}</span>
                  <span className="flex items-baseline gap-3 text-sm">
                    {formatInr(p.price)}
                    <span className={`text-xs ${changeColor(p.changePct)}`}>{formatPct(p.changePct)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
