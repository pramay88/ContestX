import "server-only";

import { cookies } from "next/headers";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export const SESSION_COOKIE_NAME = "cx_session";
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000;

export interface ContestXSession {
  uid: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  };
}

function toSession(decoded: DecodedIdToken): ContestXSession {
  return {
    uid: decoded.uid,
    email: typeof decoded.email === "string" ? decoded.email : null,
    name: typeof decoded.name === "string" ? decoded.name : null,
    picture: typeof decoded.picture === "string" ? decoded.picture : null,
    emailVerified: decoded.email_verified === true,
    isAdmin: decoded.admin === true,
  };
}

export async function getCurrentSession(): Promise<ContestXSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await getFirebaseAdminAuth().verifySessionCookie(sessionCookie, true);
    return toSession(decoded);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<ContestXSession> {
  const session = await getCurrentSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  return session;
}

export async function requireAdmin(): Promise<ContestXSession> {
  const session = await requireUser();
  if (!session.isAdmin) throw new Error("FORBIDDEN");
  return session;
}
