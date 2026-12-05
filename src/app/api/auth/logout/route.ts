import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, verifyCsrf } from "@/lib/firebase/csrf";
import { SESSION_COOKIE_NAME } from "@/lib/firebase/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request) || !verifyCsrf(request)) {
    return NextResponse.json({ error: "Request verification failed." }, { status: 403 });
  }

  const response = NextResponse.json({ success: true }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });

  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
