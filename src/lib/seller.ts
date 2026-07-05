import { prisma } from "@/lib/db";

const FOUNDER_SELLER_EMAIL = "founder@shiplog.local";

export async function getOrCreateFounderSeller() {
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
