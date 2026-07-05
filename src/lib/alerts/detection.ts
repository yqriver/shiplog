export type AlertSeverity = "critical" | "warning" | "info";
export type AlertType =
  | "DELIVERY_EXCEPTION"
  | "RETURNED"
  | "STUCK_IN_TRANSIT"
  | "CUSTOMS_HOLD"
  | "DAMAGED"
  | "OTHER";

export interface DetectedException {
  alertType: AlertType;
  severity: AlertSeverity;
  message: string;
}

interface DetectionRule {
  alertType: AlertType;
  severity: AlertSeverity;
  keywords: string[];
  message: (trackingNumber: string, description?: string) => string;
}

const rules: DetectionRule[] = [
  {
    alertType: "RETURNED",
    severity: "critical",
    keywords: [
      "returned",
      "return to sender",
      "retour",
      "退回",
      "退回发件人",
    ],
    message: (tn, desc) =>
      `Shipment ${tn} is being returned to sender${desc ? `: ${desc}` : ""}.`,
  },
  {
    alertType: "CUSTOMS_HOLD",
    severity: "critical",
    keywords: [
      "customs",
      "held by customs",
      "clearance",
      "清关",
      "海关",
      " Held",
    ],
    message: (tn, desc) =>
      `Shipment ${tn} is held at customs${desc ? `: ${desc}` : ""}.`,
  },
  {
    alertType: "DAMAGED",
    severity: "critical",
    keywords: ["damaged", "broken", "destroyed", "破损", "损坏"],
    message: (tn, desc) =>
      `Shipment ${tn} was reported damaged${desc ? `: ${desc}` : ""}.`,
  },
  {
    alertType: "DELIVERY_EXCEPTION",
    severity: "warning",
    keywords: [
      "delivery exception",
      "failed delivery",
      "undeliverable",
      "address issue",
      "delivery failed",
      "派送异常",
      "无法投递",
    ],
    message: (tn, desc) =>
      `Delivery exception for ${tn}${desc ? `: ${desc}` : ""}.`,
  },
];

/**
 * Detect exceptions from a carrier event description.
 *
 * Returns the first matching rule. If no rule matches, no exception is
 * reported. In the worker, repeated scans handle "stuck" separately.
 */
export function detectException(
  trackingNumber: string,
  statusCode?: string,
  statusDescription?: string,
): DetectedException | null {
  const text = `${statusCode ?? ""} ${statusDescription ?? ""}`.toLowerCase();

  for (const rule of rules) {
    if (rule.keywords.some((kw) => text.includes(kw.toLowerCase()))) {
      return {
        alertType: rule.alertType,
        severity: rule.severity,
        message: rule.message(trackingNumber, statusDescription),
      };
    }
  }

  return null;
}

/**
 * Detect shipments stuck in transit for too long.
 *
 * This is independent of keyword matching and compares the latest event
 * timestamp to a threshold.
 */
export function detectStuckShipment(
  trackingNumber: string,
  lastEventAt: Date,
  thresholdDays: number,
): DetectedException | null {
  const ageDays =
    (Date.now() - lastEventAt.getTime()) / (1000 * 60 * 60 * 24);

  if (ageDays < thresholdDays) return null;

  return {
    alertType: "STUCK_IN_TRANSIT",
    severity: "warning",
    message: `Shipment ${trackingNumber} has had no carrier updates for ${Math.floor(
      ageDays,
    )} days.`,
  };
}
