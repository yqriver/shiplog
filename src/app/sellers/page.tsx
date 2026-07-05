import { redirect } from "next/navigation";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/app/components/LogoutButton";
import { Nav } from "@/app/components/Nav";
import { CreateSellerForm } from "@/app/components/CreateSellerForm";

export default async function SellersPage() {
  const session = await getFounderSession();

  if (!session.isAuthenticated) {
    redirect("/login");
  }

  const sellers = await prisma.seller.findMany({
    orderBy: { createdAt: "asc" },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Sellers
        </h1>
        <LogoutButton />
      </header>

      <Nav current="sellers" />

      <section className="mb-8 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-500">
          Create seller
        </h2>
        <CreateSellerForm />
      </section>

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">WeCom webhook</th>
                <th className="px-4 py-3 font-medium">Alert email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {sellers.map((seller) => (
                <tr key={seller.id}>
                  <td className="px-4 py-3 text-white">{seller.name}</td>
                  <td className="px-4 py-3 text-zinc-300">{seller.email}</td>
                  <td className="px-4 py-3 text-zinc-300">
                    {seller.wecomWebhookUrl ? "Configured" : "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">
                    {seller.alertEmail ?? "—"}
                  </td>
                </tr>
              ))}
              {sellers.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No sellers yet.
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
