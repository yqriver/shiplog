import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/app/api/auth/middleware";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const take = Math.min(Number(searchParams.get("take") ?? "50"), 100);

  const runs = await prisma.syncRun.findMany({
    orderBy: { createdAt: "desc" },
    take,
  });

  return NextResponse.json({ runs });
}
