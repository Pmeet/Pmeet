import { glossary } from "@/lib/glossary";

/**
 * A metric label that explains itself: hovering (or long-pressing on mobile)
 * shows the plain-language definition from the glossary.
 */
export function MetricLabel({ k, children }: { k: string; children: React.ReactNode }) {
  const help = glossary[k];
  if (!help) return <>{children}</>;
  return (
    <span title={help} className="cursor-help underline decoration-dotted decoration-zinc-400 underline-offset-2">
      {children}
    </span>
  );
}

export function MetricRow({ k, label, value }: { k: string; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-zinc-100 py-2 last:border-0 dark:border-zinc-800">
      <dt className="text-sm text-zinc-500">
        <MetricLabel k={k}>{label}</MetricLabel>
      </dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}
