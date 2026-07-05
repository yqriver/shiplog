import { prisma } from "@/lib/db";
import type { Seller } from "@prisma/client";

const FOUNDER_SELLER_EMAIL = "founder@shiplog.local";

export async function getOrCreateFounderSeller(): Promise<Seller> {
  const seller = await prisma.seller.findUnique({
    where: { email: FOUNDER_SELLER_EMAIL },
  });

  if (seller) {
    return seller;
  }

  return prisma.seller.create({
    data: {
      email: FOUNDER_SELLER_EMAIL,
      name: "Founder",
    },
  });
}

export async function listSellers(): Promise<Seller[]> {
  return prisma.seller.findMany({
    orderBy: { createdAt: "asc" },
  });
}

export async function getSellerById(id: string): Promise<Seller | null> {
  return prisma.seller.findUnique({
    where: { id },
  });
}

export interface CreateSellerInput {
  name: string;
  email: string;
  wecomWebhookUrl?: string;
  alertEmail?: string;
}

export async function createSeller(
  input: CreateSellerInput,
): Promise<Seller> {
  return prisma.seller.create({
    data: {
      name: input.name,
      email: input.email,
      wecomWebhookUrl: input.wecomWebhookUrl,
      alertEmail: input.alertEmail,
    },
  });
}
