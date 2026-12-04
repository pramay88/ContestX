import type { PlatformIdsForContext } from '@/lib/platforms';

export type ContestPlatform = PlatformIdsForContext<'contest'>;

export type DifficultyLevel =
    | 'beginner'
    | 'intermediate'
    | 'advanced'
    | 'mixed'
    | 'unknown';

export type DurationCategory = 'short' | 'medium' | 'long' | 'unknown';

export type DifficultyFilter = DifficultyLevel | 'all';
export type DurationFilter = DurationCategory | 'all';

export interface Contest {
    event: string;
    start: string;
    end: string;
    resource: ContestPlatform;
    href: string;
    status?: string;
    difficulty?: DifficultyLevel;
    durationMinutes?: number;
    durationCategory?: DurationCategory;
}

/**
 * Provider payload before the resource is normalized against our registry.
 */
export interface ProviderContest {
    event: string;
    start: string;
    end: string;
    resource: string;
    href: string;
    status?: string;
}
