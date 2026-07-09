import { Suspense } from "react";
import StockExplorer from "@/components/StockExplorer";

export const metadata = { title: "Stocks — Paisa Radar" };

export default function StocksPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Stocks</h1>
      <p className="mb-5 text-sm text-zinc-500">
        Discover NSE-listed stocks by sector, market cap, and index. Hover any column header for a
        plain-language explanation.
      </p>
      <Suspense>
        <StockExplorer />
      </Suspense>
    </div>
  );
}
