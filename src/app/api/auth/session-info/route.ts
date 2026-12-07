
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/firebase/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentSession();

  return NextResponse.json(
    session
      ? {
        authenticated: true,
        user: session,
      }
      : {
        authenticated: false,
        user: null,
      },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}
