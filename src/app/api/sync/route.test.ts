import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("/api/sync", () => {
  it("rejects unauthenticated requests", async () => {
    const req = new Request("http://localhost/api/sync", { method: "POST" });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
