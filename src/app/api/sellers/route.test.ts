import { describe, expect, it, vi } from "vitest";
import { GET as listSellers, POST as createSeller } from "./route";
import { POST as login } from "../auth/route";

vi.mock("@/lib/seller", () => ({
  listSellers: vi.fn(),
  createSeller: vi.fn(),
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

describe("/api/sellers", () => {
  it("rejects unauthenticated GET requests", async () => {
    const req = new Request("http://localhost/api/sellers");
    const res = await listSellers(req);
    expect(res.status).toBe(401);
  });

  it("returns all sellers for authenticated founder", async () => {
    const cookie = await loginAsFounder();
    const { listSellers: listSellersMock } = await import("@/lib/seller");
    listSellersMock.mockResolvedValue([
      { id: "seller-1", name: "Founder", email: "founder@shiplog.local" },
      { id: "seller-2", name: "Test", email: "test@example.com" },
    ]);

    const req = new Request("http://localhost/api/sellers", {
      headers: { Cookie: cookie },
    });

    const res = await listSellers(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.sellers).toHaveLength(2);
  });

  it("rejects unauthenticated POST requests", async () => {
    const req = new Request("http://localhost/api/sellers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test", email: "test@example.com" }),
    });

    const res = await createSeller(req);
    expect(res.status).toBe(401);
  });

  it("creates a seller for authenticated founder", async () => {
    const cookie = await loginAsFounder();
    const { createSeller: createSellerMock } = await import("@/lib/seller");
    createSellerMock.mockResolvedValue({
      id: "seller-new",
      name: "Test Seller",
      email: "test@example.com",
    });

    const req = new Request("http://localhost/api/sellers", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Seller",
        email: "test@example.com",
        wecomWebhookUrl: "https://example.com/webhook",
        alertEmail: "alerts@example.com",
      }),
    });

    const res = await createSeller(req);
    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.seller.name).toBe("Test Seller");
    expect(createSellerMock).toHaveBeenCalledWith({
      name: "Test Seller",
      email: "test@example.com",
      wecomWebhookUrl: "https://example.com/webhook",
      alertEmail: "alerts@example.com",
    });
  });

  it("returns 400 for invalid input", async () => {
    const cookie = await loginAsFounder();

    const req = new Request("http://localhost/api/sellers", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", email: "not-an-email" }),
    });

    const res = await createSeller(req);
    expect(res.status).toBe(400);
  });
});
