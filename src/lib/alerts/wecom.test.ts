import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { sendWeComMessage } from "./wecom";

describe("sendWeComMessage", () => {
  beforeEach(() => {
    process.env.WECOM_WEBHOOK_URL = "https://qyapi.weixin.qq.com/fake";
    vi.resetAllMocks();
  });

  afterEach(() => {
    delete process.env.WECOM_WEBHOOK_URL;
  });

  it("throws when webhook url is missing", async () => {
    delete process.env.WECOM_WEBHOOK_URL;
    await expect(sendWeComMessage({ text: "hello" })).rejects.toThrow(
      "WECOM_WEBHOOK_URL is not configured",
    );
  });

  it("sends text payload", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ errcode: 0, errmsg: "ok" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await sendWeComMessage({ text: "Alert!" });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(init.body as string);
    expect(body.msgtype).toBe("text");
    expect(body.text.content).toBe("Alert!");
  });

  it("throws on WeCom error response", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ errcode: 40001, errmsg: "invalid credential" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendWeComMessage({ text: "Alert!" })).rejects.toThrow(
      "WeCom error 40001",
    );
  });
});
