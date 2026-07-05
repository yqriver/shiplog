import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { DatabaseError } from "@/lib/errors";
import type { ParsedShipmentRow } from "@/lib/csv";

export interface PersistResult {
  created: number;
  updated: number;
  unchanged: number;
}

export async function persistShipments(
  sellerId: string,
  shipments: ParsedShipmentRow[],
): Promise<PersistResult> {
  const result: PersistResult = {
    created: 0,
    updated: 0,
    unchanged: 0,
  };

  for (const row of shipments) {
    try {
      const existing = await prisma.shipment.findUnique({
        where: {
          sellerId_trackingNumber: {
            sellerId,
            trackingNumber: row.trackingNumber,
          },
        },
      });

      if (!existing) {
        await prisma.shipment.create({
          data: {
            sellerId,
            trackingNumber: row.trackingNumber,
            carrier: row.carrier,
            orderReference: row.orderReference,
          },
        });
        result.created += 1;
        continue;
      }

      const hasChanged =
        existing.carrier !== row.carrier ||
        existing.orderReference !== row.orderReference;

      if (hasChanged) {
        await prisma.shipment.update({
          where: { id: existing.id },
          data: {
            carrier: row.carrier,
            orderReference: row.orderReference,
          },
        });
        result.updated += 1;
      } else {
        result.unchanged += 1;
      }
    } catch (err) {
      logger.error("Failed to persist shipment", {
        sellerId,
        trackingNumber: row.trackingNumber,
        error: err instanceof Error ? err.message : String(err),
      });
      throw new DatabaseError(
        `Failed to persist shipment ${row.trackingNumber}`,
        { cause: err },
      );
    }
  }

  return result;
}
