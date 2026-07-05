import { redirect } from "next/navigation";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/app/components/LogoutButton";
import { Nav } from "@/app/components/Nav";
import { SellerSelector } from "@/app/components/SellerSelector";

interface AlertsPageProps {
  searchParams: Promise<{ sellerId?: string }>;
}

export default async function AlertsPage({ searchParams }: AlertsPageProps) {
  const session = await getFounderSession();

  if (!session.isAuthenticated) {
    redirect("/login");
  }

  const { sellerId } = await searchParams;

  const alerts = await prisma.alert.findMany({
    where: sellerId ? { sellerId } : undefined,
    include: {
      shipment: { select: { trackingNumber: true, carrier: true } },
      seller: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Alerts
        </h1>
        <LogoutButton />
      </header>

      <Nav current="alerts" />

      <section className="mb-6 flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          {sellerId ? "Filtered by seller" : "All sellers"}
        </h2>
        <SellerSelector value={sellerId ?? null} />
      </section>

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tracking</th>
                <th className="px-4 py-3 font-medium">Seller</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Severity</th>
                <th className="px-4 py-3 font-medium">Message</th>
                <th className="px-4 py-3 font-medium">Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {alerts.map((alert) => (
                <tr key={alert.id}>
                  <td className="px-4 py-3 font-mono text-white">
                    {alert.shipment.trackingNumber}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{alert.seller.name}</td>
                  <td className="px-4 py-3 text-zinc-300">{alert.alertType}</td>
                  <td className="px-4 py-3">
                    <SeverityBadge severity={alert.severity} />
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{alert.message}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {alert.sentAt?.toLocaleString() ?? "Pending"}
                  </td>
                </tr>
              ))}
              {alerts.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No alerts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    critical: "bg-red-950/50 text-red-200 border-red-900/50",
    warning: "bg-yellow-950/50 text-yellow-200 border-yellow-900/50",
    info: "bg-blue-950/50 text-blue-200 border-blue-900/50",
  };

  return (
    <span
      className={`rounded border px-2 py-0.5 text-xs ${colors[severity] ?? colors.info}`}
    >
      {severity}
    </span>
  );
}
