import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Paisa Radar — India stocks & mutual funds research",
  description:
    "Free research for Indian stocks and mutual funds: discover, filter, compare, and track — built on open AMFI and NSE data.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const nav = [
  { href: "/", label: "Home" },
  { href: "/stocks", label: "Stocks" },
  { href: "/funds", label: "Mutual Funds" },
  { href: "/compare", label: "Compare" },
  { href: "/watchlist", label: "Watchlist" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
          <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-3">
            <Link href="/" className="mr-3 shrink-0 text-lg font-bold tracking-tight">
              ₹ Paisa<span className="text-emerald-600">Radar</span>
            </Link>
            <nav className="flex gap-1 text-sm">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="shrink-0 rounded-md px-3 py-1.5 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-xs text-zinc-500">
          <p>
            Data from public AMFI and NSE sources; may be delayed or sample data. This is a
            research tool, not investment advice. Verify with official sources before investing.
          </p>
        </footer>
      </body>
    </html>
  );
}
