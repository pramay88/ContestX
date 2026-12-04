import {
    getContestsCacheKey,
    getWithSWR,
    invalidateCache,
} from '@/lib/cache';
import { fetchContestsData } from './contest.service';

export async function getCachedContests(month?: number, year?: number) {
    const cacheKey = getContestsCacheKey(month, year);

    return getWithSWR(cacheKey, () => fetchContestsData(month, year));
}

export interface RefreshContestsResult {
    cacheKey: string;
    invalidated: number;
    rebuilt?: string[];
}

/**
 * Owns the cache use case so route handlers do not need to know how the
 * provider aggregation is implemented.
 */
export async function refreshContestsCache(
    month?: number,
    year?: number,
    rebuild = false
): Promise<RefreshContestsResult> {
    const cacheKey = getContestsCacheKey(month, year);
    const invalidated = await invalidateCache([cacheKey]);

    if (rebuild) {
        await getWithSWR(
            cacheKey,
            () => fetchContestsData(month, year),
            { forceFresh: true }
        );
    }

    return {
        cacheKey,
        invalidated,
        ...(rebuild ? { rebuilt: ['contests'] } : {}),
    };
}
