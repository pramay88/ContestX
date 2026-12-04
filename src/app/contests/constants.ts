import {
    getPlatformIds,
    getPlatformOptions,
    normalizePlatformId,
} from '@/lib/platforms';
import type { PlatformIdsForContext } from '@/lib/platforms';
import type {
    Contest,
    DifficultyFilter,
    DifficultyLevel,
    DurationCategory,
    DurationFilter,
} from '@/features/contests/types/contest.types';

export const SUPPORTED_RESOURCES = getPlatformIds('contest');

export const PLATFORM_OPTIONS = getPlatformOptions('contest');

export type {
    Contest,
    DifficultyFilter,
    DifficultyLevel,
    DurationCategory,
    DurationFilter,
};

export type ContestPlatform = PlatformIdsForContext<'contest'>;

export function normalizeContestResource(
    resource: string
): ContestPlatform | null {
    return normalizePlatformId(resource, 'contest') as ContestPlatform | null;
}
