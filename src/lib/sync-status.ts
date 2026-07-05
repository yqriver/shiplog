export interface SyncHealth {
  status: "healthy" | "stale" | "failing" | "unknown";
  lastRunAt: Date | null;
  lastRunStatus: string | null;
  staleMinutes: number;
}

interface LastRun {
  status: string;
  completedAt: Date | null;
  startedAt: Date | null;
}

export function getSyncHealth(
  lastRun: LastRun | null,
  now = new Date(),
): SyncHealth {
  if (!lastRun) {
    return {
      status: "unknown",
      lastRunAt: null,
      lastRunStatus: null,
      staleMinutes: 0,
    };
  }

  if (lastRun.status === "failed") {
    return {
      status: "failing",
      lastRunAt: lastRun.completedAt ?? lastRun.startedAt ?? null,
      lastRunStatus: lastRun.status,
      staleMinutes: 0,
    };
  }

  const lastRunAt = lastRun.completedAt ?? lastRun.startedAt ?? null;
  if (!lastRunAt) {
    return {
      status: "unknown",
      lastRunAt,
      lastRunStatus: lastRun.status,
      staleMinutes: 0,
    };
  }

  const staleThresholdMinutes = Number(
    process.env.SYNC_STALE_THRESHOLD_MINUTES ?? "60",
  );
  const minutes = (now.getTime() - lastRunAt.getTime()) / 60000;

  return {
    status: minutes > staleThresholdMinutes ? "stale" : "healthy",
    lastRunAt,
    lastRunStatus: lastRun.status,
    staleMinutes: Math.floor(minutes),
  };
}

export function formatRelativeTime(date: Date | null): string {
  if (!date) return "Never";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
