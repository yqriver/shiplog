import { describe, expect, it, vi } from "vitest";
import { POST as importCsv } from "./route";
import { POST as login } from "../auth/route";

vi.mock("@/lib/seller", () => ({
  getOrCreateFounderSeller: vi.fn().mockResolvedValue({ id: "seller-1" }),
  getSellerById: vi.fn().mockResolvedValue({ id: "seller-2" }),
}));

vi.mock("@/lib/shipments", () => ({
  persistShipments: vi
    .fn()
    .mockResolvedValue({ created: 2, updated: 0, unchanged: 0 }),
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

describe("/api/import-csv", () => {
  it("rejects unauthenticated requests", async () => {
    const req = new Request("http://localhost/api/import-csv", {
      method: "POST",
      headers: { "Content-Type": "text/csv" },
      body: "tracking_number,carrier\n",
    });

    const res = await importCsv(req);
    expect(res.status).toBe(401);
  });

  it("parses and reports valid CSV rows for authenticated users", async () => {
    const cookie = await loginAsFounder();
    const csv = [
      "tracking_number,carrier,order_reference",
      "ABC123456789,4PX,ORDER-1",
      "INVALID,UNKNOWN,ORDER-2",
      "DEF987654321,Yanwen,ORDER-3",
    ].join("\n");

    const req = new Request("http://localhost/api/import-csv", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "text/csv" },
      body: csv,
    });

    const res = await importCsv(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.created).toBe(2);
    expect(body.invalidRows).toHaveLength(1);
    expect(body.invalidRows[0].row).toBe(3);
  });

  it("uses the sellerId query parameter when provided", async () => {
    const cookie = await loginAsFounder();
    const csv = [
      "tracking_number,carrier,order_reference",
      "ABC123456789,4PX,ORDER-1",
    ].join("\n");

    const req = new Request(
      "http://localhost/api/import-csv?sellerId=seller-2",
      {
        method: "POST",
        headers: { Cookie: cookie, "Content-Type": "text/csv" },
        body: csv,
      },
    );

    const res = await importCsv(req);
    expect(res.status).toBe(200);

    const { persistShipments } = await import("@/lib/shipments");
    expect(persistShipments).toHaveBeenCalledWith("seller-2", expect.any(Array));
  });
});
