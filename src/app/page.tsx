import { redirect } from "next/navigation";
import Link from "next/link";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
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
        <DashboardCard
          title="Last sync"
          value={lastSync ? formatSyncStatus(lastSync.status) : "Never"}
          href="/sync-runs"
        />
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

function formatSyncStatus(status: string): string {
  const map: Record<string, string> = {
    running: "Running",
    completed: "Completed",
    failed: "Failed",
  };
  return map[status] ?? status;
}
