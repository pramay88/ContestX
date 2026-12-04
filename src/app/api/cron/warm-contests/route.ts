import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { refreshContestsCache } from '@/features/contests/services/contest-queries.service';
import { getCurrentContestPeriod } from '@/features/contests/services/home-stats.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(request: NextRequest): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
        console.error('CRON_SECRET is not configured');
        return false;
    }

    const authorization = request.headers.get('authorization') ?? '';
    const expected = `Bearer ${secret}`;

    const actualBuffer = Buffer.from(authorization);
    const expectedBuffer = Buffer.from(expected);

    return actualBuffer.length === expectedBuffer.length
        && timingSafeEqual(actualBuffer, expectedBuffer);
}

/**
 * Daily Vercel Cron endpoint.
 * Configure CRON_SECRET in Vercel and vercel.json.
 */
export async function GET(request: NextRequest) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { month, year } = getCurrentContestPeriod();
        const result = await refreshContestsCache(month, year, true);

        return NextResponse.json(
            {
                success: true,
                period: { month: month + 1, year },
                cacheKey: result.cacheKey,
                invalidated: result.invalidated,
                rebuilt: result.rebuilt ?? [],
                timestamp: new Date().toISOString(),
            },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (error) {
        console.error('Scheduled contest cache warming failed:', error);
        return NextResponse.json(
            { error: 'Scheduled cache warming failed' },
            { status: 500, headers: { 'Cache-Control': 'no-store' } },
        );
    }
}
