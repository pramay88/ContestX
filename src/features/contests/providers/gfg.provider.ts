import type { ProviderContest } from '../types/contest.types';
import { normalizeDateTime } from './provider.utils';

interface GfgContestRecord {
    name?: string;
    start_time?: string;
    end_time?: string;
    slug?: string;
    status?: string;
}

interface GfgContestResponse {
    results?: {
        upcoming?: GfgContestRecord[];
        past?: GfgContestRecord[];
    };
}

const GFG_CONTESTS_API_URL =
    'https://gfg-contests-api.vercel.app/api/gfg-contests';

export async function fetchGfgContests(): Promise<ProviderContest[]> {
    try {
        const response = await fetch(GFG_CONTESTS_API_URL, {
            next: { revalidate: 300 },
        });

        if (!response.ok) {
            console.error('Failed to fetch from GFG API:', response.statusText);
            return [];
        }

        const raw = (await response.json()) as GfgContestResponse;
        const upcoming = raw?.results?.upcoming ?? [];
        const past = raw?.results?.past ?? [];

        return [...upcoming, ...past].map((contest) => ({
            event: contest.name || '',
            start: normalizeDateTime(contest.start_time || ''),
            end: normalizeDateTime(contest.end_time || ''),
            resource: 'geeksforgeeks.org',
            href: `https://practice.geeksforgeeks.org/contest/${contest.slug || ''}`,
            status: contest.status || '',
        }));
    } catch (error) {
        console.error('Error fetching from GFG API:', error);
        return [];
    }
}
