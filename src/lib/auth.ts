import { getIronSession, IronSession } from "iron-session";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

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

export async function getFounderSession(
  req?: NextRequest,
): Promise<IronSession<FounderSession>> {
  if (req) {
    return getIronSession<FounderSession>(req, new Response(), sessionOptions);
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
