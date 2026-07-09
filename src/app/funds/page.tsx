import { Suspense } from "react";
import FundExplorer from "@/components/FundExplorer";

export const metadata = { title: "Mutual Funds — Paisa Radar" };

export default function FundsPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Mutual Funds</h1>
      <p className="mb-5 text-sm text-zinc-500">
        Discover schemes by category, AMC, AUM, risk, and returns. Compare only within the same
        category for a fair view.
      </p>
      <Suspense>
        <FundExplorer />
      </Suspense>
    </div>
  );
}
