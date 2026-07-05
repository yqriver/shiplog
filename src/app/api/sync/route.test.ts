import { describe, expect, it, vi, beforeEach } from "vitest";
import { POST } from "./route";
import { POST as login } from "../auth/route";

const mockRunSync = vi.fn();

vi.mock("@/worker", () => ({
  runSync: (...args: unknown[]) => mockRunSync(...args),
}));

async function loginAsFounder(): Promise<string> {
  const req = new Request("http://localhost/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: process.env.FOUNDER_USERNAME,
      password: process.env.FOUNDER_PASSWORD,
    }),
  });

  const res = await login(req);
  expect(res.status).toBe(200);

  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error("No session cookie returned");
  return cookie;
}

describe("/api/sync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejects unauthenticated requests", async () => {
    const req = new Request("http://localhost/api/sync", { method: "POST" });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("runs a manual sync and returns counts", async () => {
    const cookie = await loginAsFounder();
    mockRunSync.mockResolvedValue({ processed: 5, failed: 1 });

    const req = new Request("http://localhost/api/sync", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ limit: 10 }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.processed).toBe(5);
    expect(body.failed).toBe(1);

    expect(mockRunSync).toHaveBeenCalledWith(
      expect.objectContaining({ triggeredBy: "manual", limit: 10 }),
    );
  });

  it("returns 500 when sync fails", async () => {
    const cookie = await loginAsFounder();
    mockRunSync.mockRejectedValue(new Error("DB down"));

    const req = new Request("http://localhost/api/sync", {
      method: "POST",
      headers: { Cookie: cookie },
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
  });
});
