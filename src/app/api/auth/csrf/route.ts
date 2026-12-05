import { NextResponse } from "next/server";
import { createCsrfToken, CSRF_COOKIE_NAME } from "@/lib/firebase/csrf";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = createCsrfToken();
  const response = NextResponse.json({ success: true }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });

  response.cookies.set(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 10 * 60,
  });

  return response;
}
