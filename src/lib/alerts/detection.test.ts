import { describe, expect, it } from "vitest";
import { detectException, detectStuckShipment } from "./detection";

describe("detectException", () => {
  it("detects returned shipments", () => {
    const result = detectException("TN123456", "RT", "Returned to sender");
    expect(result).not.toBeNull();
    expect(result?.alertType).toBe("RETURNED");
    expect(result?.severity).toBe("critical");
  });

  it("detects customs hold", () => {
    const result = detectException("TN123456", undefined, "Held by customs");
    expect(result?.alertType).toBe("CUSTOMS_HOLD");
    expect(result?.severity).toBe("critical");
  });

  it("detects delivery exception", () => {
    const result = detectException("TN123456", undefined, "Delivery failed");
    expect(result?.alertType).toBe("DELIVERY_EXCEPTION");
    expect(result?.severity).toBe("warning");
  });

  it("detects damaged", () => {
    const result = detectException("TN123456", undefined, "Package damaged");
    expect(result?.alertType).toBe("DAMAGED");
    expect(result?.severity).toBe("critical");
  });

  it("returns null for benign events", () => {
    const result = detectException("TN123456", "IT", "In transit");
    expect(result).toBeNull();
  });
});

describe("detectStuckShipment", () => {
  it("returns null when shipment is fresh", () => {
    const result = detectStuckShipment("TN123456", new Date(), 7);
    expect(result).toBeNull();
  });

  it("detects old shipments as stuck", () => {
    const old = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const result = detectStuckShipment("TN123456", old, 7);
    expect(result?.alertType).toBe("STUCK_IN_TRANSIT");
    expect(result?.severity).toBe("warning");
    expect(result?.message).toContain("10 days");
  });
});
