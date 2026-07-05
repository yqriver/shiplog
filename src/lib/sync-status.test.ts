import { describe, expect, it } from "vitest";
import { getSyncHealth, formatRelativeTime } from "./sync-status";

describe("getSyncHealth", () => {
  it("returns unknown when no run exists", () => {
    const health = getSyncHealth(null);
    expect(health.status).toBe("unknown");
    expect(health.lastRunAt).toBeNull();
  });

  it("returns failing when last run failed", () => {
    const health = getSyncHealth({
      status: "failed",
      completedAt: new Date("2026-07-05T12:00:00Z"),
      startedAt: new Date("2026-07-05T11:59:00Z"),
    });
    expect(health.status).toBe("failing");
  });

  it("returns healthy when last run completed recently", () => {
    const now = new Date("2026-07-05T12:00:00Z");
    const health = getSyncHealth(
      {
        status: "completed",
        completedAt: new Date("2026-07-05T11:30:00Z"),
        startedAt: null,
      },
      now,
    );
    expect(health.status).toBe("healthy");
  });

  it("returns stale when last run completed long ago", () => {
    const now = new Date("2026-07-05T14:00:00Z");
    const health = getSyncHealth(
      {
        status: "completed",
        completedAt: new Date("2026-07-05T12:00:00Z"),
        startedAt: null,
      },
      now,
    );
    expect(health.status).toBe("stale");
  });
});

describe("formatRelativeTime", () => {
  it("returns Never for null", () => {
    expect(formatRelativeTime(null)).toBe("Never");
  });

  it("returns Just now for recent times", () => {
    expect(formatRelativeTime(new Date(Date.now() - 30 * 1000))).toBe(
      "Just now",
    );
  });

  it("returns minutes for recent past", () => {
    expect(formatRelativeTime(new Date(Date.now() - 5 * 60 * 1000))).toBe(
      "5m ago",
    );
  });
});
