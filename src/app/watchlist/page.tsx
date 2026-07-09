import WatchlistClient from "@/components/WatchlistClient";

export const metadata = { title: "Watchlist — Paisa Radar" };

export default function WatchlistPage() {
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Watchlist</h1>
      <p className="mb-5 text-sm text-zinc-500">
        Assets you are tracking, saved on this device. Alerts arrive in phase 2.
      </p>
      <WatchlistClient />
    </div>
  );
}
