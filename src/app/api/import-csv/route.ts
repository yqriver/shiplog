import { NextRequest, NextResponse } from "next/server";
import { parseShipmentCsv } from "@/lib/csv";
import { ValidationError } from "@/lib/errors";

export async function POST(request: NextRequest) {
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

    // TODO: persist valid shipments to database once Prisma client is wired.
    // For Week 1, we return the parsed result without writing to the database.

    return NextResponse.json({
      validCount: valid.length,
      invalidRows: invalid.map((row) => ({
        row: row.row,
        reason: row.reason,
      })),
    });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 },
    );
  }
}
