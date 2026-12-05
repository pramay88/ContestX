import { NextRequest, NextResponse } from "next/server";
import {
  getContactSubmissionStats,
  storeContactSubmission,
  validateContactSubmission,
} from "@/lib/contact";
import { requireAdmin } from "@/lib/firebase/session";
import {
  enforceRateLimit,
  getRateLimitIdentifier,
  rateLimitResponse,
} from "@/lib/firebase/rate-limit";
import { assertSameOrigin } from "@/lib/firebase/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

// Contact submissions contain personal information; only administrators may read them.
export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    const status = error instanceof Error && error.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status, headers: NO_STORE });
  }

  try {
    const stats = await getContactSubmissionStats();
    return NextResponse.json({ total: stats.total, recent: stats.recent }, { headers: NO_STORE });
  } catch (error) {
    console.error("[api/contact] Admin read failed:", error);
    return NextResponse.json({ error: "Unable to retrieve contact submissions." }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request: NextRequest) {
  // The public form is same-origin only. This is not a replacement for CSRF tokens
  // on authenticated mutations; it prevents cross-site browser form submissions.
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403, headers: NO_STORE });
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415, headers: NO_STORE });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 8_192) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413, headers: NO_STORE });
  }

  const limit = await enforceRateLimit({
    key: `contact:ip:${getRateLimitIdentifier(request)}`,
    limit: 5,
    windowSeconds: 10 * 60,
  });
  if (!limit.allowed) return rateLimitResponse(limit);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: NO_STORE });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400, headers: NO_STORE });
  }

  const input = body as Record<string, unknown>;
  const submission = validateContactSubmission({
    type: input.type as "feedback" | "question" | "testimonial" | undefined,
    name: typeof input.name === "string" ? input.name : undefined,
    email: typeof input.email === "string" ? input.email : undefined,
    subject: typeof input.subject === "string" ? input.subject : undefined,
    message: typeof input.message === "string" ? input.message : undefined,
  });

  if (!submission) {
    return NextResponse.json({ error: "Please complete all required fields." }, { status: 400, headers: NO_STORE });
  }

  try {
    const saved = await storeContactSubmission(submission);
    if (!saved) {
      return NextResponse.json(
        { error: "Contact storage is not configured. Please try again later." },
        { status: 503, headers: NO_STORE },
      );
    }
    return NextResponse.json({ success: true }, { status: 201, headers: NO_STORE });
  } catch (error) {
    console.error("[api/contact] Submission storage failed:", error);
    return NextResponse.json({ error: "Failed to submit contact form." }, { status: 500, headers: NO_STORE });
  }
}
