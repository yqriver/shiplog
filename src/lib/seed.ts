import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";

const FOUNDER_SELLER_EMAIL = "founder@shiplog.local";

/**
 * Ensure the canonical founder seller exists.
 *
 * This is idempotent and safe to run on every startup.
 */
export async function seedFounderSeller(): Promise<void> {
  const existing = await prisma.seller.findUnique({
    where: { email: FOUNDER_SELLER_EMAIL },
  });

  if (existing) {
    logger.info("Founder seller already exists", { sellerId: existing.id });
    return;
  }

  const seller = await prisma.seller.create({
    data: {
      email: FOUNDER_SELLER_EMAIL,
      name: "Founder",
    },
  });

  logger.info("Created founder seller", { sellerId: seller.id });
}

export async function seed(): Promise<void> {
  await seedFounderSeller();
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error("Seed failed", {
        error: err instanceof Error ? err.message : String(err),
      });
      process.exit(1);
    });
}
