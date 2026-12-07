import { NextRequest, NextResponse } from 'next/server';
import { getCachedContests } from '@/features/contests/services/contest-queries.service';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const monthParam = searchParams.get('month');
        const yearParam = searchParams.get('year');

        // Reject malformed values instead of silently accepting parseInt prefixes.
        if (monthParam !== null && !/^(?:[1-9]|1[0-2])$/.test(monthParam)) {
            return NextResponse.json({ error: 'Invalid month. Use a value from 1 to 12.' }, { status: 400 });
        }
        if (yearParam !== null && !/^\d{4}$/.test(yearParam)) {
            return NextResponse.json({ error: 'Invalid year.' }, { status: 400 });
        }

        const parsedYear = yearParam === null ? undefined : Number(yearParam);
        if (parsedYear !== undefined && (parsedYear < 2000 || parsedYear > 2100)) {
            return NextResponse.json({ error: 'Invalid year.' }, { status: 400 });
        }

        // The public API accepts 1-indexed months; internal Date APIs use 0-11.
        const month = monthParam === null ? undefined : Number(monthParam) - 1;
        const year = parsedYear;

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
