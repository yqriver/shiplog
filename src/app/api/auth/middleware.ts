import { NextRequest, NextResponse } from "next/server";
import { getFounderSession } from "@/lib/auth";

export async function requireAuth(request: NextRequest) {
  const session = await getFounderSession(request);

  if (!session.isAuthenticated) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
  }

  return null;
}
