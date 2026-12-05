import "server-only";

import { timingSafeEqual, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";

export const CSRF_COOKIE_NAME = "cx_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createCsrfToken(): string {
  return randomBytes(32).toString("hex");
}

export function assertSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

export function verifyCsrf(request: NextRequest): boolean {
  const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME);

  return Boolean(
    cookieToken &&
      headerToken &&
      /^[a-f0-9]{64}$/.test(cookieToken) &&
      /^[a-f0-9]{64}$/.test(headerToken) &&
      safeEqual(cookieToken, headerToken),
  );
}
