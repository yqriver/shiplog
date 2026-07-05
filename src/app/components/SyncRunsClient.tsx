"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SyncRun {
  id: string;
  status: string;
  triggeredBy: string;
  startedAt: Date | null;
  completedAt: Date | null;
  processedCount: number | null;
  failedCount: number | null;
  errorSummary: string | null;
}

interface SyncRunsClientProps {
  runs: SyncRun[];
}

export function SyncRunsClient({ runs }: SyncRunsClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleRunNow() {
    setLoading(true);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      if (!res.ok) throw new Error("Sync failed");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/50">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium">Processed</th>
              <th className="px-4 py-3 font-medium">Failed</th>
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
                <td className="px-4 py-3">
                  <TriggerBadge triggeredBy={run.triggeredBy} />
                </td>
                <td className="px-4 py-3 text-zinc-300">{run.processedCount ?? "—"}</td>
                <td className="px-4 py-3 text-zinc-300">{run.failedCount ?? "—"}</td>
                <td className="px-4 py-3 text-zinc-500">
                  {run.startedAt ? new Date(run.startedAt).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3 text-zinc-500">
                  {run.completedAt ? new Date(run.completedAt).toLocaleString() : "—"}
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
                  colSpan={7}
                  className="px-4 py-8 text-center text-zinc-500"
                >
                  No sync runs yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t border-zinc-800 p-4">
        <button
          onClick={handleRunNow}
          disabled={loading}
          className="rounded bg-white px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Running..." : "Run now"}
        </button>
      </div>
    </section>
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

function TriggerBadge({ triggeredBy }: { triggeredBy: string }) {
  const colors: Record<string, string> = {
    cron: "bg-zinc-800 text-zinc-300 border-zinc-700",
    manual: "bg-zinc-900 text-zinc-200 border-zinc-700",
  };

  return (
    <span
      className={`rounded border px-2 py-0.5 text-xs ${colors[triggeredBy] ?? colors.cron}`}
    >
      {triggeredBy}
    </span>
  );
}
