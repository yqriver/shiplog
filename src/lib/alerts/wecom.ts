import { ChatError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export interface WeComMessage {
  text: string;
  /** Optional base64-encoded PNG image. */
  screenshotBase64?: string;
}

function loadWebhookUrl(): string {
  const url = process.env.WECOM_WEBHOOK_URL;
  if (!url) {
    throw new ChatError("WECOM_WEBHOOK_URL is not configured", "wecom");
  }
  return url;
}

/**
 * Send a text message to a WeCom group robot.
 *
 * WeCom group bot docs: https://developer.work.weixin.qq.com/document/path/91770
 */
export async function sendWeComMessage(
  message: WeComMessage,
  webhookUrl?: string,
): Promise<void> {
  const url = webhookUrl ?? loadWebhookUrl();

  logger.info("Sending WeCom message", {
    hasScreenshot: !!message.screenshotBase64,
    usesCustomWebhook: !!webhookUrl,
  });

  const payload: Record<string, unknown> = {
    msgtype: message.screenshotBase64 ? "image" : "text",
  };

  if (message.screenshotBase64) {
    payload.image = {
      base64: message.screenshotBase64,
      md5: "",
    };
  } else {
    payload.text = {
      content: message.text,
    };
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new ChatError(
      `WeCom webhook returned ${response.status}`,
      "wecom",
    );
  }

  const body = (await response.json()) as { errcode?: number; errmsg?: string };

  if (body.errcode !== 0) {
    throw new ChatError(
      `WeCom error ${body.errcode}: ${body.errmsg ?? "unknown"}`,
      "wecom",
    );
  }
}
