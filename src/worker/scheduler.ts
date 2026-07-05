/**
 * ShipLog scheduled worker.
 *
 * Runs `runSync` on a cron schedule. Keeps the process alive so the cron
 * fires repeatedly. Use `npm run worker:start` to invoke.
 */

import cron from "node-cron";
import { runSync } from "@/worker";
import { assertRequiredEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/db";

export interface SchedulerOptions {
  schedule: string;
  staleAfterMinutes: number;
  limit: number;
  stuckThresholdDays: number;
}

export interface SchedulerState {
  isRunning: boolean;
  schedule: string;
  lastRunAt: Date | null;
  lastRunStatus: "success" | "error" | null;
}

function loadSchedule(): string {
  const schedule = process.env.CRON_SCHEDULE;
  if (!schedule) {
    return "*/15 * * * *";
  }

  if (!cron.validate(schedule)) {
    throw new Error(`Invalid CRON_SCHEDULE: ${schedule}`);
  }

  return schedule;
}

export function createScheduler(options: SchedulerOptions) {
  let isRunning = false;
  let lastRunAt: Date | null = null;
  let lastRunStatus: "success" | "error" | null = null;
  let task: ReturnType<typeof cron.schedule> | null = null;

  async function scheduledRun(): Promise<void> {
    if (isRunning) {
      logger.warn("Skipping scheduled sync run: previous run still in progress");
      return;
    }

    isRunning = true;
    lastRunAt = new Date();

    try {
      await runSync({
        staleAfterMinutes: options.staleAfterMinutes,
        limit: options.limit,
        stuckThresholdDays: options.stuckThresholdDays,
        triggeredBy: "cron",
      });
      lastRunStatus = "success";
    } catch (err) {
      lastRunStatus = "error";
      logger.error("Scheduled sync run failed", {
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      isRunning = false;
    }
  }

  return {
    start() {
      task = cron.schedule(options.schedule, scheduledRun, {
        name: "shiplog-sync",
      });

      // Run immediately on startup so the first sync happens right away.
      void scheduledRun();

      const shutdown = async (signal: string) => {
        logger.info(`Shutting down scheduler (${signal})`);
        task?.stop();
        await prisma.$disconnect();
        process.exit(0);
      };

      process.on("SIGTERM", () => void shutdown("SIGTERM"));
      process.on("SIGINT", () => void shutdown("SIGINT"));
    },
    stop() {
      task?.stop();
    },
    getState(): SchedulerState {
      return {
        isRunning,
        schedule: options.schedule,
        lastRunAt,
        lastRunStatus,
      };
    },
    // Exposed for tests
    runOnce: scheduledRun,
  };
}

export function startScheduler(): void {
  assertRequiredEnv();

  const schedule = loadSchedule();
  const staleAfterMinutes = Number(
    process.env.SYNC_STALE_AFTER_MINUTES ?? "30",
  );
  const limit = Number(process.env.SYNC_LIMIT ?? "100");
  const stuckThresholdDays = Number(
    process.env.SYNC_STUCK_THRESHOLD_DAYS ?? "7",
  );

  logger.info("Starting ShipLog scheduler", {
    schedule,
    staleAfterMinutes,
    limit,
  });

  const scheduler = createScheduler({
    schedule,
    staleAfterMinutes,
    limit,
    stuckThresholdDays,
  });

  scheduler.start();
}
