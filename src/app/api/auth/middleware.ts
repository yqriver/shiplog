import { NextRequest, NextResponse } from "next/server";
import { getFounderSession } from "@/lib/auth";

export async function requireAuth(request: NextRequest) {
  const unauthorizedResponse = NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 },
  );
  const session = await getFounderSession(request, unauthorizedResponse);

  if (!session.isAuthenticated) {
    return unauthorizedResponse;
  }

  return null;
}
