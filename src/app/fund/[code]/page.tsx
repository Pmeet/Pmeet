import Link from "next/link";
import { notFound } from "next/navigation";
import { MetricRow } from "@/components/Metric";
import WatchButton from "@/components/WatchButton";
import { changeColor, formatCrore, formatDate, formatInr, formatPct } from "@/lib/format";
import { getFunds } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function FundPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const funds = await getFunds();
  const fund = funds.find((f) => f.schemeCode === decodeURIComponent(code));
  if (!fund) notFound();

  const peers = funds
    .filter((f) => f.subCategory === fund.subCategory && f.schemeCode !== fund.schemeCode)
    .sort((a, b) => (b.aumCr ?? 0) - (a.aumCr ?? 0))
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold leading-snug">{fund.schemeName}</h1>
        <p className="text-zinc-500">{fund.amc}</p>
        <p className="mt-1 text-xs text-zinc-400">
          {fund.category} · {fund.subCategory} · Scheme code {fund.schemeCode}
        </p>
      </div>

      <div className="mb-6 flex gap-2">
        <WatchButton kind="fund" id={fund.schemeCode} title={fund.schemeName} subtitle={`${fund.amc} · ${fund.subCategory}`} />
        <Link
          href={`/compare?ids=fund:${fund.schemeCode}`}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium dark:border-zinc-700"
        >
          ⇄ Compare
        </Link>
      </div>

      <dl className="mb-8 rounded-lg border border-zinc-200 px-4 py-1 dark:border-zinc-800">
        <MetricRow k="nav" label="NAV" value={`${formatInr(fund.nav)} (${formatDate(fund.navDate)})`} />
        <MetricRow k="aumCr" label="AUM" value={formatCrore(fund.aumCr)} />
        <MetricRow k="returns1y" label="1Y return" value={<span className={changeColor(fund.returns1y)}>{formatPct(fund.returns1y, false)}</span>} />
        <MetricRow k="returns3y" label="3Y return (annualised)" value={<span className={changeColor(fund.returns3y)}>{formatPct(fund.returns3y, false)}</span>} />
        <MetricRow k="returns5y" label="5Y return (annualised)" value={<span className={changeColor(fund.returns5y)}>{formatPct(fund.returns5y, false)}</span>} />
        <MetricRow k="risk" label="Riskometer" value={fund.risk} />
        <MetricRow k="category" label="Category" value={`${fund.category} · ${fund.subCategory}`} />
        <MetricRow k="launchDate" label="Launched" value={formatDate(fund.launchDate)} />
      </dl>
      <p className="mb-8 text-xs text-zinc-400">Last updated {formatDate(fund.lastUpdated)}. Hover any label for what it means.</p>

      {peers.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Other {fund.subCategory} schemes
          </h2>
          <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {peers.map((p) => (
              <li key={p.schemeCode}>
                <Link href={`/fund/${p.schemeCode}`} className="flex items-baseline justify-between gap-3 px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-900">
                  <span className="min-w-0 truncate text-sm font-medium">{p.schemeName}</span>
                  <span className={`shrink-0 text-xs ${changeColor(p.returns1y)}`}>
                    {formatPct(p.returns1y, false)} 1Y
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
