/**
 * Alert orchestrator: persist alerts, dedupe by seller+shipment+type, and send
 * via WeCom primary / email fallback.
 */

import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { getSellerById } from "@/lib/seller";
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
  const dedupeKey = `${context.sellerId}:${context.trackingNumber}:${exception.alertType}`;

  let alert;
  try {
    alert = await prisma.alert.create({
      data: {
        shipmentId: context.shipmentId,
        sellerId: context.sellerId,
        alertType: exception.alertType,
        severity: exception.severity,
        message: exception.message,
        dedupeKey,
      },
    });
  } catch {
    logger.info("Alert already dispatched, skipping", { dedupeKey });
    return;
  }

  const seller = await getSellerById(context.sellerId);
  if (!seller) {
    logger.error("Seller not found for alert dispatch", {
      sellerId: context.sellerId,
    });
    return;
  }

  const webhookUrl = seller.wecomWebhookUrl ?? process.env.WECOM_WEBHOOK_URL;
  const alertEmail = seller.alertEmail ?? process.env.OPERATOR_EMAIL;

  let channel: string | null = null;
  let sentAt: Date | null = null;

  if (webhookUrl) {
    const wecomSent = await trySendWeCom(webhookUrl, exception.message);
    if (wecomSent) {
      channel = "wecom";
      sentAt = new Date();
    }
  }

  if (!sentAt && alertEmail) {
    const emailSent = await trySendEmail(
      alertEmail,
      seller.name,
      context,
      exception.message,
    );
    if (emailSent) {
      channel = "email";
      sentAt = new Date();
    }
  }

  if (!sentAt) {
    logger.warn("No alert channel available for seller", {
      sellerId: seller.id,
      trackingNumber: context.trackingNumber,
    });
    return;
  }

  await prisma.alert.update({
    where: { id: alert.id },
    data: { channel, sentAt },
  });
}

async function trySendWeCom(
  webhookUrl: string,
  text: string,
): Promise<boolean> {
  try {
    await sendWeComMessage({ text }, webhookUrl);
    return true;
  } catch (err) {
    logger.warn("WeCom send failed, falling back to email", {
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

async function trySendEmail(
  to: string,
  sellerName: string,
  context: AlertContext,
  text: string,
): Promise<boolean> {
  try {
    await sendEmail({
      to,
      subject: `[ShipLog] ${sellerName} — ${context.carrier} alert: ${context.trackingNumber}`,
      text: buildEmailBody(context, text),
    });
    return true;
  } catch (err) {
    logger.error("Email fallback failed", {
      trackingNumber: context.trackingNumber,
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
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
