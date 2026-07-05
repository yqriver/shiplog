import { redirect } from "next/navigation";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/app/components/LogoutButton";
import { Nav } from "@/app/components/Nav";
import { SyncRunsClient } from "@/app/components/SyncRunsClient";

export default async function SyncRunsPage() {
  const session = await getFounderSession();

  if (!session.isAuthenticated) {
    redirect("/login");
  }

  const runs = await prisma.syncRun.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Sync runs
        </h1>
        <LogoutButton />
      </header>

      <Nav current="sync-runs" />

      <SyncRunsClient runs={runs} />
    </main>
  );
}
