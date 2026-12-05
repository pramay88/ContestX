import { NextRequest, NextResponse } from "next/server";
import {
  assertSameOrigin,
  verifyCsrf,
} from "@/lib/firebase/csrf";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from "@/lib/firebase/session";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request) || !verifyCsrf(request)) {
    return NextResponse.json({ error: "Request verification failed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const idToken =
    typeof body === "object" && body !== null && "idToken" in body &&
    typeof body.idToken === "string"
      ? body.idToken
      : "";

  if (!idToken || idToken.length > 12_000) {
    return NextResponse.json({ error: "Invalid sign-in token." }, { status: 400 });
  }

  try {
    const auth = getFirebaseAdminAuth();
    const decoded = await auth.verifyIdToken(idToken, true);

    if (decoded.email_verified !== true) {
      return NextResponse.json(
        { error: "Verify your email address before signing in." },
        { status: 403 },
      );
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });

    const response = NextResponse.json({ success: true }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
    response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error("[auth/session] Session creation failed:", error);
    return NextResponse.json({ error: "Unable to create a session." }, { status: 401 });
  }
}
