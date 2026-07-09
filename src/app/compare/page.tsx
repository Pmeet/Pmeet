import { Suspense } from "react";
import CompareClient from "@/components/CompareClient";

export const metadata = { title: "Compare — Paisa Radar" };

export default function ComparePage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Compare</h1>
      <p className="mb-5 text-sm text-zinc-500">
        Put 2–5 stocks or funds side by side. The best value in each numeric row is marked ▲.
      </p>
      <Suspense>
        <CompareClient />
      </Suspense>
    </div>
  );
}
