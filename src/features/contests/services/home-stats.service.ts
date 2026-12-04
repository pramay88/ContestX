import { getPlatformOptions } from '@/lib/platforms';
import { getRedis } from '@/lib/cache';
import type { Contest } from '../types/contest.types';

const STATS_KEY_PREFIX = 'contests:stats:v1';
const STATS_TTL_SECONDS = 45 * 24 * 60 * 60;
const DEFAULT_TIME_ZONE = 'Asia/Kolkata';

export interface HomeStats {
    todayCount: number;
    totalServed: number;
    totalTracked: number;
    generatedAt: string;
    dataUpdatedAt: string;
}

interface HomeStatsSnapshot {
    month: string;
    totalServed: number;
    todayCounts: Record<string, number>;
    generatedAt: string;
    dataUpdatedAt: string;
}

function getTimeZone(): string {
    return process.env.CONTEST_STATS_TIME_ZONE || DEFAULT_TIME_ZONE;
}

function getDateParts(date: Date, timeZone: string) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);

    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return {
        year: Number(values.year),
        month: Number(values.month),
        day: Number(values.day),
        dateKey: `${values.year}-${values.month}-${values.day}`,
    };
}

export function getCurrentContestPeriod(date = new Date()) {
    const parts = getDateParts(date, getTimeZone());
    return { month: parts.month - 1, year: parts.year };
}

function getStatsKey(year: number, month: number): string {
    return `${STATS_KEY_PREFIX}:${year}-${String(month + 1).padStart(2, '0')}`;
}

function getMonthKey(dateKey: string): string {
    return dateKey.slice(0, 7);
}

/**
 * Build a compact monthly snapshot from the exact contest dataset that is
 * stored in Redis. Only daily counts and totals are persisted for the homepage.
 */
export async function persistHomeStats(
    contests: Contest[],
    month: number,
    year: number,
): Promise<void> {
    const redis = getRedis();
    if (!redis) return;

    const timezone = getTimeZone();
    const todayParts = getDateParts(new Date(), timezone);
    const targetMonthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

    // The homepage snapshot is for the active month only. Calendar navigation
    // to historical/future months must not overwrite the homepage snapshot.
    if (targetMonthKey !== getMonthKey(todayParts.dateKey)) return;

    const todayCounts: Record<string, number> = {};

    for (const contest of contests) {
        const start = new Date(contest.start);
        if (Number.isNaN(start.getTime())) continue;

        const parts = getDateParts(start, timezone);
        const dateKey = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
        todayCounts[dateKey] = (todayCounts[dateKey] ?? 0) + 1;
    }

    const snapshot: HomeStatsSnapshot = {
        month: targetMonthKey,
        totalServed: contests.length,
        todayCounts,
        generatedAt: new Date().toISOString(),
        dataUpdatedAt: new Date().toISOString(),
    };

    try {
        await redis.set(getStatsKey(year, month), snapshot, { ex: STATS_TTL_SECONDS });
    } catch (error) {
        // Statistics are derived data. A stats-cache failure must never fail
        // the primary contest fetch or prevent the calendar from working.
        console.error('Failed to persist homepage contest statistics:', error);
    }
}


/**
 * Backfills the derived snapshot if the contest cache already existed before
 * this feature was deployed. This avoids requiring an upstream fetch merely
 * to initialize homepage statistics.
 */
export async function ensureHomeStatsSnapshot(
    contests: Contest[],
    month: number,
    year: number,
): Promise<void> {
    const redis = getRedis();
    if (!redis) return;

    try {
        const existing = await redis.get<HomeStatsSnapshot>(getStatsKey(year, month));
        if (existing) return;
    } catch (error) {
        console.error('Failed to check homepage statistics snapshot:', error);
        return;
    }

    await persistHomeStats(contests, month, year);
}

/**
 * Reads only the compact Redis statistics snapshot. It deliberately does not
 * fetch contests or call external providers on a homepage request.
 */
export async function getHomeStats(): Promise<HomeStats | null> {
    const redis = getRedis();
    if (!redis) return null;

    const timezone = getTimeZone();
    const today = getDateParts(new Date(), timezone);
    const month = today.month - 1;
    const key = getStatsKey(today.year, month);

    try {
        const snapshot = await redis.get<HomeStatsSnapshot>(key);
        if (!snapshot || snapshot.month !== `${today.year}-${String(today.month).padStart(2, '0')}`) {
            return null;
        }

        return {
            todayCount: snapshot.todayCounts[today.dateKey] ?? 0,
            totalServed: snapshot.totalServed,
            totalTracked: getPlatformOptions('contest').length,
            generatedAt: snapshot.generatedAt,
            dataUpdatedAt: snapshot.dataUpdatedAt,
        };
    } catch (error) {
        console.error('Failed to read homepage contest statistics:', error);
        return null;
    }
}
