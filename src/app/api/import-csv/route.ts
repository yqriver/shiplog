import { NextRequest, NextResponse } from "next/server";
import { parseShipmentCsv } from "@/lib/csv";
import { ValidationError, DatabaseError } from "@/lib/errors";
import { requireAuth } from "@/app/api/auth/middleware";
import { getOrCreateFounderSeller } from "@/lib/seller";
import { persistShipments } from "@/lib/shipments";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
      return NextResponse.json(
        { error: "File must be a CSV" },
        { status: 400 },
      );
    }

    const text = await file.text();
    const { valid, invalid } = parseShipmentCsv(text);

    const seller = await getOrCreateFounderSeller();
    const persistResult = await persistShipments(seller.id, valid);

    logger.info("CSV import completed", {
      sellerId: seller.id,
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
