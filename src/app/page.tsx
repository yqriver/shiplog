import { redirect } from "next/navigation";
import Link from "next/link";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSyncHealth, formatRelativeTime } from "@/lib/sync-status";
import { LogoutButton } from "@/app/components/LogoutButton";
import { SellerSelector } from "@/app/components/SellerSelector";

interface HomePageProps {
  searchParams: Promise<{ sellerId?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const session = await getFounderSession();

  if (!session.isAuthenticated) {
    redirect("/login");
  }

  const { sellerId } = await searchParams;

  const [shipmentCount, alertCount, lastSync] = await Promise.all([
    prisma.shipment.count({
      where: sellerId ? { sellerId } : undefined,
    }),
    prisma.alert.count({
      where: sellerId ? { sellerId } : undefined,
    }),
    prisma.syncRun.findFirst({ orderBy: { createdAt: "desc" } }),
  ]);

  const health = getSyncHealth(lastSync);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            ShipLog
          </h1>
          <p className="mt-1 text-zinc-400">
            Shipment exception alerts for cross-border sellers.
          </p>
        </div>
        <LogoutButton />
      </header>

      <nav className="mb-8 flex gap-4 border-b border-zinc-800 pb-4">
        <Link
          href="/"
          className="text-sm font-medium text-white"
        >
          Dashboard
        </Link>
        <Link
          href="/shipments"
          className="text-sm text-zinc-400 hover:text-white"
        >
          Shipments
        </Link>
        <Link
          href="/alerts"
          className="text-sm text-zinc-400 hover:text-white"
        >
          Alerts
        </Link>
        <Link
          href="/sync-runs"
          className="text-sm text-zinc-400 hover:text-white"
        >
          Sync runs
        </Link>
        <Link
          href="/sellers"
          className="text-sm text-zinc-400 hover:text-white"
        >
          Sellers
        </Link>
      </nav>

      <section className="mb-6 flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Overview
        </h2>
        <SellerSelector value={sellerId ?? null} />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <DashboardCard
          title="Shipments"
          value={shipmentCount}
          href={sellerId ? `/shipments?sellerId=${sellerId}` : "/shipments"}
        />
        <DashboardCard
          title="Alerts"
          value={alertCount}
          href={sellerId ? `/alerts?sellerId=${sellerId}` : "/alerts"}
        />
        <HealthCard health={health} />
      </section>

      <section className="mt-8 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-500">
          Import shipments
        </h2>
        <p className="text-sm text-zinc-400">
          Use the{" "}
          <Link href="/shipments" className="text-white hover:underline">
            shipments page
          </Link>{" "}
          to upload a CSV.
        </p>
      </section>
    </main>
  );
}

function DashboardCard({
  title,
  value,
  href,
}: {
  title: string;
  value: string | number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700"
    >
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {title}
      </p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </Link>
  );
}

function HealthCard({ health }: { health: import("@/lib/sync-status").SyncHealth }) {
  const colors: Record<string, string> = {
    healthy:
      "border-emerald-900/50 bg-emerald-950/30 text-emerald-200",
    stale:
      "border-yellow-900/50 bg-yellow-950/30 text-yellow-200",
    failing:
      "border-red-900/50 bg-red-950/30 text-red-200",
    unknown:
      "border-zinc-800 bg-zinc-900/50 text-zinc-400",
  };

  const labels: Record<string, string> = {
    healthy: "Healthy",
    stale: "Stale",
    failing: "Failed",
    unknown: "Unknown",
  };

  return (
    <Link
      href="/sync-runs"
      className={`rounded-lg border p-4 transition hover:border-zinc-700 ${colors[health.status]}`}
    >
      <p className="text-xs font-medium uppercase tracking-wide opacity-80">
        Last sync
      </p>
      <p className="mt-2 text-2xl font-semibold">{labels[health.status]}</p>
      <p className="mt-1 text-xs opacity-80">{formatRelativeTime(health.lastRunAt)}</p>
    </Link>
  );
}
