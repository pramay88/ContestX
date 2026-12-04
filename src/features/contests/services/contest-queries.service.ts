import {
    getContestsCacheKey,
    getWithSWR,
    invalidateCache,
} from '@/lib/cache';
import type { Contest } from '../types/contest.types';
import { fetchContestsData } from './contest.service';
import {
    getCurrentContestPeriod,
    persistHomeStats,
    ensureHomeStatsSnapshot,
} from './home-stats.service';

function resolvePeriod(month?: number, year?: number) {
    const current = getCurrentContestPeriod();
    return {
        month: month ?? current.month,
        year: year ?? current.year,
    };
}

/**
 * All contest cache reads/writes pass through this service. When the active
 * month is fetched or refreshed, the same dataset also updates the compact
 * homepage statistics snapshot.
 */
async function fetchAndUpdateDerivedData(month: number, year: number): Promise<Contest[]> {
    const contests = await fetchContestsData(month, year);
    await persistHomeStats(contests, month, year);
    return contests;
}

export async function getCachedContests(month?: number, year?: number) {
    const period = resolvePeriod(month, year);
    const cacheKey = getContestsCacheKey(period.month, period.year);

    const result = await getWithSWR(
        cacheKey,
        () => fetchAndUpdateDerivedData(period.month, period.year),
    );

    // Backfill stats when the contest cache predates this feature. This only
    // derives data from Redis-cached contests; it never calls providers on the
    // homepage request path.
    await ensureHomeStatsSnapshot(result.data, period.month, period.year);

    return result;
}

export interface RefreshContestsResult {
    cacheKey: string;
    invalidated: number;
    rebuilt?: string[];
}

export async function refreshContestsCache(
    month?: number,
    year?: number,
    rebuild = false
): Promise<RefreshContestsResult> {
    const period = resolvePeriod(month, year);
    const cacheKey = getContestsCacheKey(period.month, period.year);
    const invalidated = await invalidateCache([cacheKey]);

    if (rebuild) {
        await getWithSWR(
            cacheKey,
            () => fetchAndUpdateDerivedData(period.month, period.year),
            { forceFresh: true }
        );
    }

    return {
        cacheKey,
        invalidated,
        ...(rebuild ? { rebuilt: ['contests', 'homepage-stats'] } : {}),
    };
}
