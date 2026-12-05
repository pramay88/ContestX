import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, verifyCsrf } from "@/lib/firebase/csrf";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from "@/lib/firebase/session";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";
import {
  enforceRateLimit,
  getRateLimitIdentifier,
  rateLimitResponse,
} from "@/lib/firebase/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request) || !verifyCsrf(request)) {
    return NextResponse.json({ error: "Request verification failed." }, { status: 403, headers: NO_STORE });
  }

  const limit = await enforceRateLimit({
    key: `auth:session:ip:${getRateLimitIdentifier(request)}`,
    limit: 15,
    windowSeconds: 60,
  });
  if (!limit.allowed) return rateLimitResponse(limit);

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 16_384) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: NO_STORE });
  }

  const idToken =
    typeof body === "object" && body !== null && !Array.isArray(body) &&
    "idToken" in body && typeof body.idToken === "string"
      ? body.idToken
      : "";

  if (!idToken || idToken.length > 12_000) {
    return NextResponse.json({ error: "Invalid sign-in token." }, { status: 400, headers: NO_STORE });
  }

  try {
    const auth = getFirebaseAdminAuth();
    const decoded = await auth.verifyIdToken(idToken, true);

    if (decoded.email_verified !== true) {
      return NextResponse.json(
        { error: "Verify your email address before signing in." },
        { status: 403, headers: NO_STORE },
      );
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });

    const response = NextResponse.json({ success: true }, { headers: NO_STORE });
    response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, sessionCookieOptions());
    return response;
  } catch (error) {
    // Do not log the ID token or raw Firebase error details.
    console.warn("[auth/session] Session creation rejected.", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Unable to create a session." }, { status: 401, headers: NO_STORE });
  }
}
