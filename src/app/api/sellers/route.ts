import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/app/api/auth/middleware";
import { listSellers, createSeller } from "@/lib/seller";
import { logger } from "@/lib/logger";

const createSellerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  wecomWebhookUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  alertEmail: z.string().email("Must be a valid email").optional().or(z.literal("")),
});

export async function GET(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  const sellers = await listSellers();
  return NextResponse.json({ sellers });
}

export async function POST(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = createSellerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const { name, email, wecomWebhookUrl, alertEmail } = parsed.data;

    const seller = await createSeller({
      name,
      email,
      wecomWebhookUrl: wecomWebhookUrl || undefined,
      alertEmail: alertEmail || undefined,
    });

    logger.info("Seller created", { sellerId: seller.id, email: seller.email });

    return NextResponse.json({ seller }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A seller with this email already exists" },
        { status: 409 },
      );
    }

    logger.error("Failed to create seller", {
      error: err instanceof Error ? err.message : String(err),
    });

    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create seller" },
      { status: 500 },
    );
  }
}
