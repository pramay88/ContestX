import { getRedis } from '@/lib/cache';

export type ContactSubmissionType = 'feedback' | 'question' | 'testimonial';
export type ContactSubmissionStatus = 'new' | 'in_progress' | 'resolved';

export interface ContactSubmission {
    id: string;
    type: ContactSubmissionType;
    name: string;
    email?: string;
    subject: string;
    message: string;
    createdAt: string;
    status: ContactSubmissionStatus;
}

const CONTACT_SUBMISSIONS_KEY = 'contact:submissions';
const CONTACT_SUBMISSIONS_COUNT_KEY = 'contact:submissions:count';
const CONTACT_SUBMISSION_STATUSES_KEY = 'contact:submissions:statuses';
const MAX_STORED_SUBMISSIONS = 200;

export interface ContactSubmissionInput {
    type: ContactSubmissionType;
    name: string;
    email?: string;
    subject: string;
    message: string;
}

export function validateContactSubmission(input: Partial<ContactSubmissionInput>): ContactSubmissionInput | null {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    if (
        (input.type !== undefined && typeof input.type !== 'string') ||
        (input.name !== undefined && typeof input.name !== 'string') ||
        (input.subject !== undefined && typeof input.subject !== 'string') ||
        (input.message !== undefined && typeof input.message !== 'string') ||
        (input.email !== undefined && typeof input.email !== 'string')
    ) return null;

    const type = input.type;
    const name = input.name?.trim();
    const subject = input.subject?.trim();
    const message = input.message?.trim();
    const email = input.email?.trim();

    if (!type || !['feedback', 'question', 'testimonial'].includes(type)) {
        return null;
    }

    if (!name || name.length < 2 || name.length > 80) {
        return null;
    }

    if (!subject || subject.length < 3 || subject.length > 120) {
        return null;
    }

    if (!message || message.length < 10 || message.length > 2000) {
        return null;
    }

    if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return null;
    }

    return {
        type,
        name,
        email: email || undefined,
        subject,
        message,
    };
}

export async function storeContactSubmission(input: ContactSubmissionInput): Promise<ContactSubmission | null> {
    const redis = getRedis();

    if (!redis) {
        return null;
    }

    const submission: ContactSubmission = {
        id: crypto.randomUUID(),
        type: input.type,
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
        createdAt: new Date().toISOString(),
        status: 'new',
    };

    await redis.lpush(CONTACT_SUBMISSIONS_KEY, JSON.stringify(submission));
    await redis.ltrim(CONTACT_SUBMISSIONS_KEY, 0, MAX_STORED_SUBMISSIONS - 1);
    await redis.incr(CONTACT_SUBMISSIONS_COUNT_KEY);

    return submission;
}

const VALID_STATUSES: ContactSubmissionStatus[] = ["new", "in_progress", "resolved"];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Handles both legacy JSON strings and Upstash values already decoded as objects. */
export function parseContactSubmission(value: unknown): ContactSubmission | null {
    let parsed: unknown = value;

    if (typeof parsed === "string") {
        try {
            parsed = JSON.parse(parsed);
        } catch {
            return null;
        }
    }

    if (!isRecord(parsed)) return null;

    const { id, type, name, subject, message, createdAt } = parsed;
    if (
        typeof id !== "string" || !id || id.length > 80 ||
        typeof type !== "string" || !["feedback", "question", "testimonial"].includes(type) ||
        typeof name !== "string" ||
        typeof subject !== "string" ||
        typeof message !== "string" ||
        typeof createdAt !== "string" || Number.isNaN(Date.parse(createdAt))
    ) {
        return null;
    }

    return {
        id,
        type: type as ContactSubmissionType,
        name,
        ...(typeof parsed.email === "string" ? { email: parsed.email } : {}),
        subject,
        message,
        createdAt,
        status: VALID_STATUSES.includes(parsed.status as ContactSubmissionStatus)
            ? (parsed.status as ContactSubmissionStatus)
            : "new",
    };
}

export async function getContactSubmissionStats(): Promise<{ total: number; recent: ContactSubmission[] }> {
    const redis = getRedis();

    if (!redis) {
        return { total: 0, recent: [] };
    }

    const [total, recent, statuses] = await Promise.all([
        redis.get<number>(CONTACT_SUBMISSIONS_COUNT_KEY),
        redis.lrange<unknown>(CONTACT_SUBMISSIONS_KEY, 0, 4),
        redis.hgetall<Record<string, ContactSubmissionStatus>>(CONTACT_SUBMISSION_STATUSES_KEY),
    ]);

    const parsed = recent
        .map(parseContactSubmission)
        .filter((item): item is ContactSubmission => item !== null);

    return {
        total: Number(total ?? 0),
        recent: parsed.map((submission) => ({
            ...submission,
            status: VALID_STATUSES.includes(statuses?.[submission.id] as ContactSubmissionStatus)
                ? statuses![submission.id]
                : submission.status,
        })),
    };
}


export async function updateContactSubmissionStatus(
    id: string,
    status: ContactSubmissionStatus,
): Promise<boolean> {
    const redis = getRedis();
    if (!redis || !id || id.length > 80 || !['new', 'in_progress', 'resolved'].includes(status)) {
        return false;
    }

    // Confirm the submission exists before creating a status entry. The hash update itself
    // is atomic, and status metadata is kept separate to preserve existing list records.
    const stored = await redis.lrange<unknown>(CONTACT_SUBMISSIONS_KEY, 0, MAX_STORED_SUBMISSIONS - 1);
    const exists = stored.some((item) => parseContactSubmission(item)?.id === id);
    if (!exists) return false;

    await redis.hset(CONTACT_SUBMISSION_STATUSES_KEY, { [id]: status });
    return true;
}
