import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, verifyCsrf } from "@/lib/firebase/csrf";
import { requireAdmin } from "@/lib/firebase/session";
import { refreshContestsCache } from "@/features/contests/services/contest-queries.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hasValidAutomationToken(request: NextRequest): boolean {
  const expected = process.env.CACHE_REFRESH_TOKEN;
  const supplied = request.headers.get("authorization") ?? "";
  if (!expected || !supplied.startsWith("Bearer ")) return false;
  const actualBuffer = Buffer.from(supplied.slice(7));
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

async function isAuthorized(request: NextRequest): Promise<boolean> {
  if (hasValidAutomationToken(request)) return true;
  if (!assertSameOrigin(request) || !verifyCsrf(request)) return false;
  try {
    await requireAdmin();
    return true;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized" }, {
      status: 401,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  try {
    const params = request.nextUrl.searchParams;
    const monthValue = params.get("month");
    const yearValue = params.get("year");
    const month = monthValue === null ? undefined : Number(monthValue) - 1;
    const year = yearValue === null ? undefined : Number(yearValue);
    if (month !== undefined && (!Number.isInteger(month) || month < 0 || month > 11)) {
      return NextResponse.json({ error: "Invalid month." }, { status: 400 });
    }
    if (year !== undefined && (!Number.isInteger(year) || year < 2000 || year > 2100)) {
      return NextResponse.json({ error: "Invalid year." }, { status: 400 });
    }

    const result = await refreshContestsCache(month, year, params.get("rebuild") === "true");
    return NextResponse.json({
      success: true,
      invalidated: result.invalidated,
      cacheKey: result.cacheKey,
      ...(result.rebuilt ? { rebuilt: result.rebuilt } : {}),
      timestamp: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("[api/refresh] Cache refresh failed:", error);
    return NextResponse.json({ error: "Failed to refresh contest cache." }, { status: 500 });
  }
}

// Cache mutation must never be triggered by a crawler, prefetch, or link preview.
export async function GET() {
  return NextResponse.json({ error: "Method not allowed. Use POST." }, {
    status: 405,
    headers: { Allow: "POST", "Cache-Control": "no-store, max-age=0" },
  });
}
