import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/app/api/auth/middleware";
import { runSync } from "@/worker";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    const staleAfterMinutes = Number(body.staleAfterMinutes ?? 30);
    const limit = Number(body.limit ?? 100);
    const stuckThresholdDays = Number(body.stuckThresholdDays ?? 7);

    const result = await runSync({
      staleAfterMinutes,
      limit,
      stuckThresholdDays,
      triggeredBy: "manual",
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    logger.error("Manual sync failed", {
      error: err instanceof Error ? err.message : String(err),
    });

    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 },
    );
  }
}
