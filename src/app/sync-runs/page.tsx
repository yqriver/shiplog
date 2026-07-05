import { redirect } from "next/navigation";
import { getFounderSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/app/components/LogoutButton";
import { Nav } from "@/app/components/Nav";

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

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Triggered by</th>
                <th className="px-4 py-3 font-medium">Started</th>
                <th className="px-4 py-3 font-medium">Completed</th>
                <th className="px-4 py-3 font-medium">Errors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {runs.map((run) => (
                <tr key={run.id}>
                  <td className="px-4 py-3">
                    <StatusBadge status={run.status} />
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{run.triggeredBy}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {run.startedAt?.toLocaleString() ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">
                    {run.completedAt?.toLocaleString() ?? "—"}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-zinc-400">
                    {run.errorSummary ? (
                      <pre className="whitespace-pre-wrap text-xs">{run.errorSummary}</pre>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No sync runs yet.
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

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    running: "bg-blue-950/50 text-blue-200 border-blue-900/50",
    completed: "bg-emerald-950/50 text-emerald-200 border-emerald-900/50",
    failed: "bg-red-950/50 text-red-200 border-red-900/50",
  };

  return (
    <span
      className={`rounded border px-2 py-0.5 text-xs ${colors[status] ?? colors.running}`}
    >
      {status}
    </span>
  );
}
