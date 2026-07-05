/**
 * Standalone worker entry point for ShipLog.
 *
 * Run a single sync pass with:
 *   npx tsx src/worker/index.ts
 *
 * Run the scheduled worker with:
 *   npm run worker:start
 *
 * In production the scheduler is invoked by a cron job, Docker Compose
 * service, or a managed platform cron.
 */

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { queryTracking } from "@/lib/carrier/aggregator";
import { getCarrierAdapter } from "@/lib/carrier/adapters";
import { DatabaseError } from "@/lib/errors";
import { detectException, detectStuckShipment } from "@/lib/alerts/detection";
import { dispatchAlert } from "@/lib/alerts/dispatch";

interface SyncOptions {
  /** Only sync shipments that have not been updated in this many minutes. */
  staleAfterMinutes?: number;
  /** Maximum shipments to process in one run. */
  limit?: number;
  /** Number of days without updates before flagging a stuck shipment. */
  stuckThresholdDays?: number;
  /** Who triggered this run. */
  triggeredBy?: "cron" | "manual";
}

export interface SyncResult {
  processed: number;
  failed: number;
}

function minutesAgo(minutes: number): Date {
  return new Date(Date.now() - minutes * 60 * 1000);
}

export async function runSync(options: SyncOptions = {}): Promise<SyncResult> {
  const staleAfterMinutes = options.staleAfterMinutes ?? 30;
  const limit = options.limit ?? 100;
  const stuckThresholdDays = options.stuckThresholdDays ?? 7;
  const triggeredBy = options.triggeredBy ?? "cron";

  const running = await prisma.syncRun.findFirst({
    where: { status: "running" },
  });

  if (running) {
    logger.warn("Skipping sync run: another run is already in progress", {
      runId: running.id,
      startedAt: running.startedAt,
    });
    return { processed: 0, failed: 0 };
  }

  const run = await prisma.syncRun.create({
    data: {
      status: "running",
      triggeredBy,
      startedAt: new Date(),
    },
  });

  logger.info("Starting sync run", { runId: run.id, triggeredBy });

  let processed = 0;
  let failed = 0;
  const errors: string[] = [];

  try {
    const shipments = await prisma.shipment.findMany({
      where: {
        OR: [
          { updatedAt: { lte: minutesAgo(staleAfterMinutes) } },
          { status: null },
        ],
      },
      orderBy: { updatedAt: "asc" },
      take: limit,
    });

    logger.info("Found shipments to sync", {
      runId: run.id,
      count: shipments.length,
    });

    for (const shipment of shipments) {
      try {
        const result = await queryTracking({
          trackingNumber: shipment.trackingNumber,
          carrier: shipment.carrier,
        });

        const adapter = getCarrierAdapter(shipment.carrier);
        const events = adapter.normalize(result.rawEvents);

        await prisma.$transaction(async (tx) => {
          const latestEvent = events[0];

          await tx.shipment.update({
            where: { id: shipment.id },
            data: {
              status: latestEvent?.statusDescription ?? shipment.status,
              updatedAt: new Date(),
            },
          });

          if (events.length > 0) {
            await tx.carrierEvent.deleteMany({
              where: { shipmentId: shipment.id },
            });

            await tx.carrierEvent.createMany({
              data: events.map((event) => ({
                shipmentId: shipment.id,
                rawEventId: event.rawEventId,
                statusCode: event.statusCode,
                statusDescription: event.statusDescription,
                location: event.location,
                occurredAt: event.occurredAt,
              })),
            });
          }
        });

        await evaluateAlerts(shipment, events, {
          stuckThresholdDays,
        });

        processed += 1;
      } catch (err) {
        failed += 1;
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`${shipment.trackingNumber}: ${message}`);

        logger.error("Failed to sync shipment", {
          runId: run.id,
          shipmentId: shipment.id,
          trackingNumber: shipment.trackingNumber,
          error: message,
        });
      }
    }

    const errorSummary = errors.length > 0 ? errors.join("\n") : null;

    await prisma.syncRun.update({
      where: { id: run.id },
      data: {
        status: "completed",
        completedAt: new Date(),
        errorSummary,
        processedCount: processed,
        failedCount: failed,
      },
    });

    logger.info("Sync run completed", {
      runId: run.id,
      processed,
      failed,
    });

    return { processed, failed };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    await prisma.syncRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        completedAt: new Date(),
        errorSummary: message,
        processedCount: processed,
        failedCount: failed,
      },
    });

    logger.error("Sync run failed", { runId: run.id, error: message });
    throw new DatabaseError("Sync run failed", err);
  }
}

interface AlertEvaluationOptions {
  stuckThresholdDays: number;
}

async function evaluateAlerts(
  shipment: {
    id: string;
    sellerId: string;
    trackingNumber: string;
    carrier: string;
    orderReference: string | null;
  },
  events: import("@/lib/carrier/types").CarrierEvent[],
  options: AlertEvaluationOptions,
): Promise<void> {
  const context = {
    shipmentId: shipment.id,
    sellerId: shipment.sellerId,
    trackingNumber: shipment.trackingNumber,
    carrier: shipment.carrier,
    orderReference: shipment.orderReference,
  };

  for (const event of events) {
    const exception = detectException(
      shipment.trackingNumber,
      event.statusCode,
      event.statusDescription,
    );

    if (exception) {
      await dispatchAlert(exception, context);
    }
  }

  const latestEvent = events[0];
  if (latestEvent) {
    const stuck = detectStuckShipment(
      shipment.trackingNumber,
      latestEvent.occurredAt,
      options.stuckThresholdDays,
    );

    if (stuck) {
      await dispatchAlert(stuck, context);
    }
  }
}

async function main(): Promise<void> {
  const staleAfterMinutes = Number(process.env.SYNC_STALE_AFTER_MINUTES ?? "30");
  const limit = Number(process.env.SYNC_LIMIT ?? "100");
  const stuckThresholdDays = Number(process.env.SYNC_STUCK_THRESHOLD_DAYS ?? "7");

  await runSync({ staleAfterMinutes, limit, stuckThresholdDays, triggeredBy: "cron" });
  await prisma.$disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    logger.error("Worker exited with error", {
      error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
  });
}

export { main };
