import { NextRequest, NextResponse } from "next/server";
import {
  getFounderSession,
  validateFounderCredentials,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password.trim()
    ) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 },
      );
    }

    if (!validateFounderCredentials(username, password)) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const successResponse = NextResponse.json({ success: true });
    const session = await getFounderSession(request, successResponse);
    session.isAuthenticated = true;
    await session.save();

    return successResponse;
  } catch {
    return NextResponse.json(
      { error: "Login failed" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const successResponse = NextResponse.json({ success: true });
  const session = await getFounderSession(request, successResponse);
  session.destroy();
  return successResponse;
}
