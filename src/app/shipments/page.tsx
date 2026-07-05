import { redirect } from "next/navigation";
import Link from "next/link";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CsvUploadForm } from "@/app/components/CsvUploadForm";
import { LogoutButton } from "@/app/components/LogoutButton";
import { Nav } from "@/app/components/Nav";
import { SellerSelector } from "@/app/components/SellerSelector";

interface ShipmentsPageProps {
  searchParams: Promise<{ sellerId?: string }>;
}

export default async function ShipmentsPage({ searchParams }: ShipmentsPageProps) {
  const session = await getFounderSession();

  if (!session.isAuthenticated) {
    redirect("/login");
  }

  const { sellerId } = await searchParams;

  const shipments = await prisma.shipment.findMany({
    where: sellerId ? { sellerId } : undefined,
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Shipments
        </h1>
        <LogoutButton />
      </header>

      <Nav current="shipments" />

      <section className="mb-6 flex items-center justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          {sellerId ? "Filtered by seller" : "All sellers"}
        </h2>
        <SellerSelector value={sellerId ?? null} />
      </section>

      <section className="mb-8 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-500">
          Import shipments
        </h2>
        <CsvUploadForm sellerId={sellerId} />
      </section>

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Tracking</th>
                <th className="px-4 py-3 font-medium">Carrier</th>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {shipments.map((shipment) => (
                <tr key={shipment.id}>
                  <td className="px-4 py-3 font-mono text-white">
                    <Link
                      href={`/shipments/${shipment.id}`}
                      className="hover:underline"
                    >
                      {shipment.trackingNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{shipment.carrier}</td>
                  <td className="px-4 py-3 text-zinc-300">
                    {shipment.orderReference ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{shipment.status ?? "—"}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {shipment.updatedAt.toLocaleString()}
                  </td>
                </tr>
              ))}
              {shipments.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No shipments yet. Upload a CSV to get started.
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
