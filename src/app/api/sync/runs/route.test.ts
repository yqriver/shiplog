import { describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { POST as login } from "../../auth/route";

vi.mock("@/lib/db", () => ({
  prisma: {
    syncRun: {
      findMany: vi.fn(),
    },
  },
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

describe("/api/sync/runs", () => {
  it("rejects unauthenticated requests", async () => {
    const req = new Request("http://localhost/api/sync/runs");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("returns recent sync runs", async () => {
    const cookie = await loginAsFounder();
    const { prisma } = await import("@/lib/db");
    const runs = [
      { id: "run-1", status: "completed", triggeredBy: "cron" },
      { id: "run-2", status: "failed", triggeredBy: "manual" },
    ];
    vi.mocked(prisma.syncRun.findMany).mockResolvedValue(runs as never);

    const req = new Request("http://localhost/api/sync/runs", {
      headers: { Cookie: cookie },
    });

    const res = await GET(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.runs).toEqual(runs);
    expect(prisma.syncRun.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  });
});
