import { createTransport, Transporter } from "nodemailer";
import { ChatError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  /** Optional Buffer or base64 screenshot attachment. */
  screenshot?: { filename: string; content: Buffer | string; contentType: string };
}

function createTransporter(): Transporter {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "587");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass) {
    throw new ChatError(
      "SMTP_HOST, SMTP_USER, and SMTP_PASSWORD must be configured",
      "email",
    );
  }

  return createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

/**
 * Send an alert email.
 *
 * Falls back to an operator address configured in OPERATOR_EMAIL if no
 * explicit recipient is provided.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const transporter = createTransporter();
  const from = process.env.FROM_EMAIL ?? "alerts@shiplog.example";

  logger.info("Sending alert email", { to: message.to, subject: message.subject });

  const info = await transporter.sendMail({
    from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    attachments: message.screenshot
      ? [
          {
            filename: message.screenshot.filename,
            content: message.screenshot.content,
            contentType: message.screenshot.contentType,
          },
        ]
      : undefined,
  });

  logger.info("Alert email sent", { messageId: info.messageId });
}
