import { NextRequest, NextResponse } from "next/server";
import { parseShipmentCsv } from "@/lib/csv";
import { ValidationError, DatabaseError } from "@/lib/errors";
import { requireAuth } from "@/app/api/auth/middleware";
import { getOrCreateFounderSeller, getSellerById } from "@/lib/seller";
import { persistShipments } from "@/lib/shipments";
import { logger } from "@/lib/logger";

async function readCsvText(request: NextRequest): Promise<string> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("text/csv")) {
    return request.text();
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    throw new ValidationError("No file provided");
  }

  if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
    throw new ValidationError("File must be a CSV");
  }

  return file.text();
}

async function resolveSellerId(request: NextRequest): Promise<string> {
  const { searchParams } = new URL(request.url);
  const sellerId = searchParams.get("sellerId");

  if (!sellerId) {
    const founder = await getOrCreateFounderSeller();
    return founder.id;
  }

  const seller = await getSellerById(sellerId);
  if (!seller) {
    throw new ValidationError("Seller not found");
  }

  return seller.id;
}

export async function POST(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const sellerId = await resolveSellerId(request);
    const text = await readCsvText(request);
    const { valid, invalid } = parseShipmentCsv(text);

    const persistResult = await persistShipments(sellerId, valid);

    logger.info("CSV import completed", {
      sellerId,
      created: persistResult.created,
      updated: persistResult.updated,
      unchanged: persistResult.unchanged,
      invalid: invalid.length,
    });

    return NextResponse.json({
      ...persistResult,
      invalidRows: invalid.map((row) => ({
        row: row.row,
        reason: row.reason,
      })),
    });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }

    if (err instanceof DatabaseError) {
      logger.error("CSV import database error", {
        message: err.message,
        code: err.code,
      });
      return NextResponse.json(
        { error: "Failed to save shipments" },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 },
    );
  }
}
