import { normalizePlatformId } from '@/lib/platforms';
import type {
    Contest,
    ContestPlatform,
    ProviderContest,
} from '../types/contest.types';
import { fetchClistContests } from '../providers/clist.provider';
import { fetchGfgContests } from '../providers/gfg.provider';
import { getContestDateRange } from '../providers/provider.utils';

function normalizeContestResource(resource: string): ContestPlatform | null {
    return normalizePlatformId(resource, 'contest') as ContestPlatform | null;
}

function filterAndValidateContests(
    contests: ProviderContest[],
    month?: number,
    year?: number
): Contest[] {
    const dateRange = getContestDateRange(month, year);
    const startOfMonth = new Date(dateRange.start);
    const endOfMonth = new Date(dateRange.end);

    return contests.flatMap((contest): Contest[] => {
        if (
            !contest.event ||
            !contest.start ||
            !contest.end ||
            !contest.resource
        ) {
            return [];
        }

        const normalizedResource = normalizeContestResource(contest.resource);

        if (!normalizedResource) {
            return [];
        }

        const start = new Date(contest.start);
        const end = new Date(contest.end);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime()) ||
            start > endOfMonth ||
            end < startOfMonth
        ) {
            return [];
        }

        return [{
            ...contest,
            resource: normalizedResource,
        }];
    });
}

/**
 * Fetches and combines provider data without involving HTTP or cache concerns.
 * Month is zero-indexed internally; year is a full calendar year.
 */
export async function fetchContestsData(
    month?: number,
    year?: number
): Promise<Contest[]> {
    const [clistContests, gfgContests] = await Promise.all([
        fetchClistContests(month, year),
        fetchGfgContests(),
    ]);

    return filterAndValidateContests(
        [...clistContests, ...gfgContests],
        month,
        year
    ).sort(
        (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
    );
}
