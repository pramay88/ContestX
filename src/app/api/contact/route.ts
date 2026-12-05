import { NextRequest, NextResponse } from "next/server";
import {
    getContactSubmissionStats,
    storeContactSubmission,
    validateContactSubmission,
} from "@/lib/contact";
import { requireAdmin } from "@/lib/firebase/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Contact submissions contain personal information. Never expose this endpoint publicly.
export async function GET() {
    try {
        await requireAdmin();
    } catch (error) {
        const status = error instanceof Error && error.message === "FORBIDDEN" ? 403 : 401;
        return NextResponse.json({ error: "Unauthorized" }, {
            status,
            headers: { "Cache-Control": "no-store, max-age=0" },
        });
    }

    try {
        const stats = await getContactSubmissionStats();
        return NextResponse.json(
            { total: stats.total, recent: stats.recent },
            { headers: { "Cache-Control": "no-store, max-age=0" } },
        );
    } catch {
        return NextResponse.json({ error: "Unable to retrieve contact submissions." }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json()) as Record<string, unknown>;
        const submission = validateContactSubmission({
            type: body.type as "feedback" | "question" | "testimonial" | undefined,
            name: typeof body.name === "string" ? body.name : undefined,
            email: typeof body.email === "string" ? body.email : undefined,
            subject: typeof body.subject === "string" ? body.subject : undefined,
            message: typeof body.message === "string" ? body.message : undefined,
        });

        if (!submission) {
            return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
        }

        const saved = await storeContactSubmission(submission);
        if (!saved) {
            return NextResponse.json(
                { error: "Contact storage is not configured. Set Upstash Redis to collect submissions." },
                { status: 503 },
            );
        }

        return NextResponse.json({ success: true }, { status: 201 });
    } catch {
        return NextResponse.json({ error: "Failed to submit contact form." }, { status: 500 });
    }
}
