import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/cache';
import { refreshContestsCache } from '@/features/contests/services/contest-queries.service';

// Optional token behavior is intentionally preserved in this refactor.
// Refresh endpoint hardening is a separate security change.
const REFRESH_TOKEN = process.env.CACHE_REFRESH_TOKEN;

function getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for');

    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }

    return request.headers.get('x-real-ip') || 'unknown';
}

export async function POST(request: NextRequest) {
    try {
        const clientIP = getClientIP(request);
        const authHeader = request.headers.get('authorization');
        const token = authHeader?.replace('Bearer ', '');
        const hasValidToken = Boolean(REFRESH_TOKEN && token === REFRESH_TOKEN);

        if (!hasValidToken) {
            const rateLimit = await checkRateLimit(clientIP);

            if (!rateLimit.allowed) {
                return NextResponse.json(
                    {
                        error: 'Rate limit exceeded',
                        message: `Too many refresh requests. Try again in ${rateLimit.resetIn} seconds.`,
                        resetIn: rateLimit.resetIn,
                    },
                    {
                        status: 429,
                        headers: {
                            'Retry-After': String(rateLimit.resetIn),
                            'X-RateLimit-Remaining': '0',
                            'X-RateLimit-Reset': String(rateLimit.resetIn),
                        },
                    }
                );
            }
        }

        const searchParams = request.nextUrl.searchParams;
        const monthParam = searchParams.get('month');
        const yearParam = searchParams.get('year');
        const rebuild = searchParams.get('rebuild') === 'true';

        const month = monthParam ? parseInt(monthParam, 10) - 1 : undefined;
        const year = yearParam ? parseInt(yearParam, 10) : undefined;

        const refreshResult = await refreshContestsCache(month, year, rebuild);

        console.log(
            `Invalidated ${refreshResult.invalidated} cache entries for key: ${refreshResult.cacheKey}`
        );

        return NextResponse.json(
            {
                success: true,
                invalidated: refreshResult.invalidated,
                keys: [refreshResult.cacheKey],
                ...(refreshResult.rebuilt
                    ? { rebuilt: refreshResult.rebuilt }
                    : {}),
                timestamp: new Date().toISOString(),
            },
            {
                headers: {
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (error) {
        console.error('Refresh API error:', error);

        return NextResponse.json(
            {
                error: 'Failed to refresh cache',
                details: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}

// Preserved for backward compatibility. Removing mutation through GET should be
// handled as a separately coordinated API behavior change.
export async function GET(request: NextRequest) {
    const url = new URL(request.url);
    url.searchParams.delete('rebuild');

    return POST(
        new NextRequest(url, {
            method: 'POST',
            headers: request.headers,
        })
    );
}
