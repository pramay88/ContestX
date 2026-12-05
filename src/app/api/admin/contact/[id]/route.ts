import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, verifyCsrf } from "@/lib/firebase/csrf";
import { requireAdmin } from "@/lib/firebase/session";
import { updateContactSubmissionStatus, type ContactSubmissionStatus } from "@/lib/contact";
import { enforceRateLimit, rateLimitResponse } from "@/lib/firebase/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!assertSameOrigin(request) || !verifyCsrf(request)) {
    return NextResponse.json({ error: "Request verification failed." }, { status: 403, headers: NO_STORE });
  }

  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    const status = error instanceof Error && error.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status, headers: NO_STORE });
  }

  const limit = await enforceRateLimit({
    key: `admin:contact-status:uid:${admin.uid}`,
    limit: 60,
    windowSeconds: 60,
  });
  if (!limit.allowed) return rateLimitResponse(limit);

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 2_048) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: NO_STORE });
  }

  const status = typeof body === "object" && body !== null && !Array.isArray(body) && "status" in body
    ? body.status
    : null;
  if (status !== "new" && status !== "in_progress" && status !== "resolved") {
    return NextResponse.json({ error: "Invalid submission status." }, { status: 400, headers: NO_STORE });
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "Invalid submission ID." }, { status: 400, headers: NO_STORE });
  }

  try {
    const updated = await updateContactSubmissionStatus(id, status as ContactSubmissionStatus);
    if (!updated) return NextResponse.json({ error: "Submission not found." }, { status: 404, headers: NO_STORE });

    return NextResponse.json({ success: true, id, status }, { headers: NO_STORE });
  } catch (error) {
    console.error("[api/admin/contact] Status update failed:", error);
    return NextResponse.json({ error: "Unable to update submission status." }, { status: 500, headers: NO_STORE });
  }
}
