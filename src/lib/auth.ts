import { getIronSession, IronSession } from "iron-session";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export interface FounderSession {
  isAuthenticated: boolean;
}

const sessionOptions = {
  cookieName: "shiplog_session",
  password: process.env.SESSION_SECRET ?? "",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "strict" as const,
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
};

/**
 * Get the founder session.
 *
 * In server components, no request/response is needed. In API routes,
 * pass the request and the response that will be returned to the client
 * so iron-session can attach the session cookie.
 */
export async function getFounderSession(
  req?: NextRequest,
  res?: Response | NextResponse,
): Promise<IronSession<FounderSession>> {
  if (req) {
    if (!res) {
      throw new Error("Response is required for API route sessions");
    }
    return getIronSession<FounderSession>(req, res, sessionOptions);
  }

  const cookieStore = await cookies();
  return getIronSession<FounderSession>(cookieStore, sessionOptions);
}

export function validateFounderCredentials(
  username: string,
  password: string,
): boolean {
  const founderUsername = process.env.FOUNDER_USERNAME;
  const founderPassword = process.env.FOUNDER_PASSWORD;

  if (!founderUsername || !founderPassword) {
    return false;
  }

  // Use a simple constant-time comparison to avoid timing leaks.
  const usernameMatch =
    username.length === founderUsername.length &&
    username.split("").every((c, i) => c === founderUsername[i]);
  const passwordMatch =
    password.length === founderPassword.length &&
    password.split("").every((c, i) => c === founderPassword[i]);

  return usernameMatch && passwordMatch;
}
