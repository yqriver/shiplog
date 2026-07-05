import { describe, expect, it } from "vitest";
import { POST as login, DELETE as logout } from "./route";

describe("/api/auth", () => {
  it("logs in with valid founder credentials", async () => {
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
    expect(res.headers.get("set-cookie")).toBeTruthy();
  });

  it("rejects invalid credentials", async () => {
    const req = new Request("http://localhost/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "wrong" }),
    });

    const res = await login(req);
    expect(res.status).toBe(401);
  });

  it("logs out", async () => {
    const req = new Request("http://localhost/api/auth", { method: "DELETE" });
    const res = await logout(req);
    expect(res.status).toBe(200);
  });
});
