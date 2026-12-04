import { getPlatformIds } from '@/lib/platforms';
import type { ProviderContest } from '../types/contest.types';
import {
    getContestDateRange,
    normalizeDateTime,
} from './provider.utils';

const CLIST_API_USERNAME = process.env.CLIST_API_USERNAME || '';
const CLIST_API_KEY = process.env.CLIST_API_KEY || '';

/**
 * CLIST supplies contest data for every configured contest platform except
 * GeeksforGeeks, which has its own provider.
 */
const CLIST_RESOURCE_IDS = getPlatformIds('contest').filter(
    (resource) => resource !== 'geeksforgeeks.org'
);

interface ClistContestRecord {
    event?: string;
    start?: string;
    end?: string;
    resource?: string;
    href?: string;
}

interface ClistContestResponse {
    objects?: ClistContestRecord[];
}

export async function fetchClistContests(
    month?: number,
    year?: number
): Promise<ProviderContest[]> {
    if (!CLIST_API_USERNAME || !CLIST_API_KEY) {
        console.error('CLIST API credentials are not set');
        return [];
    }

    const dateRange = getContestDateRange(month, year);
    const params = new URLSearchParams({
        limit: '500',
        start__gt: dateRange.start,
        end__lt: dateRange.end,
        order_by: 'start',
        resource__in: CLIST_RESOURCE_IDS.join(','),
    });
    const apiUrl = `https://clist.by:443/api/v4/contest/?${params.toString()}`;

    try {
        const response = await fetch(apiUrl, {
            headers: {
                Authorization: `ApiKey ${CLIST_API_USERNAME}:${CLIST_API_KEY}`,
            },
            next: { revalidate: 300 },
        });

        if (!response.ok) {
            console.error('Failed to fetch from clist.by:', response.statusText);
            return [];
        }

        const data = (await response.json()) as ClistContestResponse;

        return (data.objects ?? []).map((contest) => ({
            event: contest.event || '',
            start: normalizeDateTime(contest.start || ''),
            end: normalizeDateTime(contest.end || ''),
            resource: contest.resource || '',
            href: contest.href || '',
        }));
    } catch (error) {
        console.error('Error fetching from clist.by:', error);
        return [];
    }
}
