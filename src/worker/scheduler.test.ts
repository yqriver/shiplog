import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createScheduler, startScheduler } from "./scheduler";

const mockRunSync = vi.fn();

vi.mock("@/worker", () => ({
  runSync: (...args: unknown[]) => mockRunSync(...args),
}));

vi.mock("@/lib/env", () => ({
  assertRequiredEnv: vi.fn(),
}));

describe("createScheduler", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockRunSync.mockResolvedValue({ processed: 0, failed: 0 });
  });

  it("skips run when already running", async () => {
    mockRunSync.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100)),
    );
    const scheduler = createScheduler({
      schedule: "*/15 * * * *",
      staleAfterMinutes: 30,
      limit: 100,
      stuckThresholdDays: 7,
    });

    const first = scheduler.runOnce();
    const second = scheduler.runOnce();

    await Promise.all([first, second]);

    expect(mockRunSync).toHaveBeenCalledTimes(1);
  });

  it("calls runSync with cron triggeredBy", async () => {
    const scheduler = createScheduler({
      schedule: "*/15 * * * *",
      staleAfterMinutes: 30,
      limit: 100,
      stuckThresholdDays: 7,
    });

    await scheduler.runOnce();

    expect(mockRunSync).toHaveBeenCalledWith(
      expect.objectContaining({ triggeredBy: "cron" }),
    );
  });

  it("records success state", async () => {
    const scheduler = createScheduler({
      schedule: "*/15 * * * *",
      staleAfterMinutes: 30,
      limit: 100,
      stuckThresholdDays: 7,
    });

    await scheduler.runOnce();

    expect(scheduler.getState().lastRunStatus).toBe("success");
    expect(scheduler.getState().lastRunAt).not.toBeNull();
  });

  it("records error state when runSync fails", async () => {
    mockRunSync.mockRejectedValue(new Error("boom"));
    const scheduler = createScheduler({
      schedule: "*/15 * * * *",
      staleAfterMinutes: 30,
      limit: 100,
      stuckThresholdDays: 7,
    });

    await scheduler.runOnce();

    expect(scheduler.getState().lastRunStatus).toBe("error");
  });
});

describe("startScheduler", () => {
  const originalEnv = process.env.CRON_SCHEDULE;

  beforeEach(() => {
    delete process.env.CRON_SCHEDULE;
  });

  afterEach(() => {
    if (originalEnv) {
      process.env.CRON_SCHEDULE = originalEnv;
    } else {
      delete process.env.CRON_SCHEDULE;
    }
  });

  it("throws for invalid CRON_SCHEDULE", () => {
    process.env.CRON_SCHEDULE = "invalid-cron";
    expect(() => startScheduler()).toThrow("Invalid CRON_SCHEDULE");
  });
});
