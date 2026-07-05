/**
 * Alert orchestrator: persist alerts, dedupe by shipment+type, and send
 * via WeCom primary / email fallback.
 */

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { sendWeComMessage } from "./wecom";
import { sendEmail } from "./email";
import type { DetectedException } from "./detection";

export interface AlertContext {
  shipmentId: string;
  sellerId: string;
  trackingNumber: string;
  orderReference?: string | null;
  carrier: string;
}

export async function dispatchAlert(
  exception: DetectedException,
  context: AlertContext,
): Promise<void> {
  const dedupeKey = `${context.trackingNumber}:${exception.alertType}`;

  const existing = await prisma.alert.findUnique({
    where: { dedupeKey },
  });

  if (existing) {
    logger.info("Alert already dispatched, skipping", { dedupeKey });
    return;
  }

  const alert = await prisma.alert.create({
    data: {
      shipmentId: context.shipmentId,
      sellerId: context.sellerId,
      alertType: exception.alertType,
      severity: exception.severity,
      message: exception.message,
      dedupeKey,
      channel: "wecom",
    },
  });

  const wecomSent = await trySendWeCom(exception.message);

  if (!wecomSent) {
    await trySendEmail(context, exception.message);
  }

  await prisma.alert.update({
    where: { id: alert.id },
    data: { sentAt: new Date() },
  });
}

async function trySendWeCom(text: string): Promise<boolean> {
  try {
    await sendWeComMessage({ text });
    return true;
  } catch (err) {
    logger.warn("WeCom send failed, falling back to email", {
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

async function trySendEmail(
  context: AlertContext,
  text: string,
): Promise<void> {
  try {
    const to = process.env.OPERATOR_EMAIL;
    if (!to) {
      logger.warn("OPERATOR_EMAIL not set, skipping email fallback");
      return;
    }

    await sendEmail({
      to,
      subject: `[ShipLog] ${context.carrier} alert: ${context.trackingNumber}`,
      text: buildEmailBody(context, text),
    });
  } catch (err) {
    logger.error("Email fallback failed", {
      trackingNumber: context.trackingNumber,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

function buildEmailBody(context: AlertContext, text: string): string {
  const lines = [text, ``, `Carrier: ${context.carrier}`];
  if (context.orderReference) {
    lines.push(`Order: ${context.orderReference}`);
  }
  lines.push(`Tracking: ${context.trackingNumber}`);
  return lines.join("\n");
}
