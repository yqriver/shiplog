import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { dispatchAlert } from "./dispatch";

const mockAlertCreate = vi.fn();
const mockAlertUpdate = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    alert: {
      create: (...args: unknown[]) => mockAlertCreate(...args),
      update: (...args: unknown[]) => mockAlertUpdate(...args),
    },
  },
}));

vi.mock("@/lib/seller", () => ({
  getSellerById: vi.fn(),
}));

vi.mock("./wecom", () => ({
  sendWeComMessage: vi.fn(),
}));

vi.mock("./email", () => ({
  sendEmail: vi.fn(),
}));

const context = {
  shipmentId: "shipment-1",
  sellerId: "seller-1",
  trackingNumber: "ABC123456789",
  carrier: "4PX",
  orderReference: "ORDER-1",
};

const exception = {
  alertType: "exception",
  severity: "warning",
  message: "Shipment exception",
};

async function loadMocks() {
  const { getSellerById } = await import("@/lib/seller");
  const { sendWeComMessage } = await import("./wecom");
  const { sendEmail } = await import("./email");
  return { getSellerById, sendWeComMessage, sendEmail };
}

describe("dispatchAlert", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockAlertCreate.mockResolvedValue({ id: "alert-1" });
    mockAlertUpdate.mockResolvedValue({});
  });

  afterEach(() => {
    delete process.env.WECOM_WEBHOOK_URL;
    delete process.env.OPERATOR_EMAIL;
  });

  it("uses per-seller webhook when configured", async () => {
    const { getSellerById, sendWeComMessage } = await loadMocks();
    getSellerById.mockResolvedValue({
      id: "seller-1",
      name: "Test Seller",
      wecomWebhookUrl: "https://qyapi.weixin.qq.com/seller-webhook",
    });
    sendWeComMessage.mockResolvedValue(undefined);

    await dispatchAlert(exception, context);

    expect(sendWeComMessage).toHaveBeenCalledWith(
      { text: exception.message },
      "https://qyapi.weixin.qq.com/seller-webhook",
    );
    expect(mockAlertUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ channel: "wecom" }),
      }),
    );
  });

  it("falls back to global WECOM_WEBHOOK_URL", async () => {
    process.env.WECOM_WEBHOOK_URL = "https://qyapi.weixin.qq.com/global-webhook";
    const { getSellerById, sendWeComMessage } = await loadMocks();
    getSellerById.mockResolvedValue({
      id: "seller-1",
      name: "Test Seller",
      wecomWebhookUrl: null,
    });
    sendWeComMessage.mockResolvedValue(undefined);

    await dispatchAlert(exception, context);

    expect(sendWeComMessage).toHaveBeenCalledWith(
      { text: exception.message },
      "https://qyapi.weixin.qq.com/global-webhook",
    );
  });

  it("falls back to per-seller alert email when WeCom fails", async () => {
    process.env.WECOM_WEBHOOK_URL = "https://qyapi.weixin.qq.com/global-webhook";
    const { getSellerById, sendWeComMessage, sendEmail } = await loadMocks();
    getSellerById.mockResolvedValue({
      id: "seller-1",
      name: "Test Seller",
      alertEmail: "seller-alerts@example.com",
    });
    sendWeComMessage.mockRejectedValue(new Error("WeCom failed"));
    sendEmail.mockResolvedValue(undefined);

    await dispatchAlert(exception, context);

    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "seller-alerts@example.com",
        subject: expect.stringContaining("Test Seller"),
      }),
    );
    expect(mockAlertUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ channel: "email" }),
      }),
    );
  });

  it("falls back to global OPERATOR_EMAIL", async () => {
    process.env.OPERATOR_EMAIL = "global@example.com";
    const { getSellerById, sendWeComMessage, sendEmail } = await loadMocks();
    getSellerById.mockResolvedValue({
      id: "seller-1",
      name: "Test Seller",
    });
    sendWeComMessage.mockRejectedValue(new Error("WeCom failed"));
    sendEmail.mockResolvedValue(undefined);

    await dispatchAlert(exception, context);

    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "global@example.com" }),
    );
  });

  it("does not send email when no email is configured", async () => {
    const { getSellerById, sendWeComMessage, sendEmail } = await loadMocks();
    getSellerById.mockResolvedValue({
      id: "seller-1",
      name: "Test Seller",
    });
    sendWeComMessage.mockRejectedValue(new Error("WeCom failed"));
    sendEmail.mockResolvedValue(undefined);

    await dispatchAlert(exception, context);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(mockAlertUpdate).not.toHaveBeenCalled();
  });

  it("skips dispatch when alert already exists", async () => {
    const { getSellerById, sendWeComMessage } = await loadMocks();
    mockAlertCreate.mockRejectedValue(new Error("Unique constraint"));

    await dispatchAlert(exception, context);

    expect(getSellerById).not.toHaveBeenCalled();
    expect(sendWeComMessage).not.toHaveBeenCalled();
  });
});
