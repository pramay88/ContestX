import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, verifyCsrf } from "@/lib/firebase/csrf";
import { requireAdmin } from "@/lib/firebase/session";
import { updateContactSubmissionStatus, type ContactSubmissionStatus } from "@/lib/contact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!assertSameOrigin(request) || !verifyCsrf(request)) {
    return NextResponse.json({ error: "Request verification failed." }, { status: 403 });
  }

  try {
    await requireAdmin();
  } catch (error) {
    const status = error instanceof Error && error.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }

  const status = typeof body === "object" && body !== null && "status" in body
    ? body.status
    : null;
  if (status !== "new" && status !== "in_progress" && status !== "resolved") {
    return NextResponse.json({ error: "Invalid submission status." }, { status: 400 });
  }

  const { id } = await context.params;
  const updated = await updateContactSubmissionStatus(id, status as ContactSubmissionStatus);
  if (!updated) return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  return NextResponse.json({ success: true, id, status }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
