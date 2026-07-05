import { describe, expect, it, vi } from "vitest";
import {
  getOrCreateFounderSeller,
  listSellers,
  getSellerById,
  createSeller,
} from "./seller";

const mockFindUnique = vi.fn();
const mockFindMany = vi.fn();
const mockCreate = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    seller: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      findMany: (...args: unknown[]) => mockFindMany(...args),
      create: (...args: unknown[]) => mockCreate(...args),
    },
  },
}));

const founderEmail = "founder@shiplog.local";

describe("getOrCreateFounderSeller", () => {
  it("returns existing founder seller", async () => {
    const existing = {
      id: "seller-1",
      email: founderEmail,
      name: "Founder",
    };
    mockFindUnique.mockResolvedValue(existing);

    const seller = await getOrCreateFounderSeller();

    expect(seller).toEqual(existing);
    expect(mockFindUnique).toHaveBeenCalledWith({
      where: { email: founderEmail },
    });
  });

  it("creates founder seller when missing", async () => {
    mockFindUnique.mockResolvedValue(null);
    const created = {
      id: "seller-new",
      email: founderEmail,
      name: "Founder",
    };
    mockCreate.mockResolvedValue(created);

    const seller = await getOrCreateFounderSeller();

    expect(seller).toEqual(created);
    expect(mockCreate).toHaveBeenCalledWith({
      data: { email: founderEmail, name: "Founder" },
    });
  });
});

describe("listSellers", () => {
  it("returns sellers ordered by createdAt", async () => {
    const sellers = [
      { id: "seller-1", email: "a@example.com", name: "A" },
      { id: "seller-2", email: "b@example.com", name: "B" },
    ];
    mockFindMany.mockResolvedValue(sellers);

    const result = await listSellers();

    expect(result).toEqual(sellers);
    expect(mockFindMany).toHaveBeenCalledWith({
      orderBy: { createdAt: "asc" },
    });
  });
});

describe("getSellerById", () => {
  it("returns seller by id", async () => {
    const seller = { id: "seller-1", email: "a@example.com", name: "A" };
    mockFindUnique.mockResolvedValue(seller);

    const result = await getSellerById("seller-1");

    expect(result).toEqual(seller);
    expect(mockFindUnique).toHaveBeenCalledWith({ where: { id: "seller-1" } });
  });

  it("returns null when seller not found", async () => {
    mockFindUnique.mockResolvedValue(null);

    const result = await getSellerById("missing");

    expect(result).toBeNull();
  });
});

describe("createSeller", () => {
  it("creates a seller with all fields", async () => {
    const input = {
      name: "Test Seller",
      email: "test@example.com",
      wecomWebhookUrl: "https://example.com/webhook",
      alertEmail: "alerts@example.com",
    };
    const created = { id: "seller-new", ...input };
    mockCreate.mockResolvedValue(created);

    const result = await createSeller(input);

    expect(result).toEqual(created);
    expect(mockCreate).toHaveBeenCalledWith({ data: input });
  });

  it("creates a seller with only required fields", async () => {
    const input = { name: "Test Seller", email: "test@example.com" };
    const created = { id: "seller-new", ...input };
    mockCreate.mockResolvedValue(created);

    const result = await createSeller(input);

    expect(result).toEqual(created);
    expect(mockCreate).toHaveBeenCalledWith({ data: input });
  });
});
