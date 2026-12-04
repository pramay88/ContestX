import { NextRequest, NextResponse } from 'next/server';
import { getCachedContests } from '@/features/contests/services/contest-queries.service';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const monthParam = searchParams.get('month');
        const yearParam = searchParams.get('year');

        // The public API accepts 1-indexed months; internal Date APIs use 0-11.
        const month = monthParam ? parseInt(monthParam, 10) - 1 : undefined;
        const year = yearParam ? parseInt(yearParam, 10) : undefined;

        const {
            data: contests,
            source,
            isStale,
        } = await getCachedContests(month, year);

        return NextResponse.json(
            {
                contests,
                timestamp: new Date().toISOString(),
                cache: { source, isStale },
            },
            {
                headers: {
                    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
                    'Content-Type': 'application/json',
                    'X-Cache-Source': source,
                    'X-Cache-Stale': String(isStale),
                },
            }
        );
    } catch (error) {
        console.error('API error:', error);

        return NextResponse.json(
            {
                error: 'Failed to fetch contests',
                details: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}
