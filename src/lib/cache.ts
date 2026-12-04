import { randomUUID } from 'node:crypto';
import { after } from 'next/server';
import { Redis } from '@upstash/redis';

let redis: Redis | null = null;

function getRedis(): Redis | null {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return null;
    if (!redis) {
        redis = new Redis({
            url: process.env.UPSTASH_REDIS_REST_URL,
            token: process.env.UPSTASH_REDIS_REST_TOKEN,
        });
    }
    return redis;
}

const CACHE_CONFIG = {
    FRESH_TTL_SECONDS: 30 * 60,
    TOTAL_TTL_SECONDS: 35 * 60,
    LOCK_PREFIX: 'lock:cache:',
    LOCK_TTL_SECONDS: 60,
    COLD_MISS_WAIT_MS: 8_000,
    POLL_INTERVAL_MS: 300,
} as const;

interface CacheEntry<T> {
    data: T;
    timestamp: number;
    freshUntil: number;
}

export interface CacheResult<T> {
    data: T;
    source: 'cache' | 'fetch';
    isStale: boolean;
}

export class CachePopulationTimeoutError extends Error {
    readonly retryAfterSeconds = 3;

    constructor(key: string) {
        super(`Contest data is being populated. Retry shortly. Cache key: ${key}`);
        this.name = 'CachePopulationTimeoutError';
    }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const lockKeyFor = (key: string) => `${CACHE_CONFIG.LOCK_PREFIX}${key}`;

async function acquireLock(redisClient: Redis, key: string): Promise<string | null> {
    const token = randomUUID();
    const result = await redisClient.set(lockKeyFor(key), token, {
        ex: CACHE_CONFIG.LOCK_TTL_SECONDS,
        nx: true,
    });
    return result === 'OK' ? token : null;
}

async function releaseLock(redisClient: Redis, key: string, token: string): Promise<void> {
    const script = `
        if redis.call("GET", KEYS[1]) == ARGV[1] then
            return redis.call("DEL", KEYS[1])
        end
        return 0
    `;
    await redisClient.eval(script, [lockKeyFor(key)], [token]);
}

async function readEntry<T>(redisClient: Redis, key: string): Promise<CacheEntry<T> | null> {
    return redisClient.get<CacheEntry<T>>(key);
}

function toCacheResult<T>(
    entry: CacheEntry<T>,
    source: CacheResult<T>['source'] = 'cache',
): CacheResult<T> {
    return {
        data: entry.data,
        source,
        isStale: Date.now() >= entry.freshUntil,
    };
}

// Fetch exactly once. A Redis SET failure must not cause a second provider fetch.
async function fetchAndCache<T>(key: string, fetchFn: () => Promise<T>): Promise<CacheResult<T>> {
    const data = await fetchFn();
    const now = Date.now();
    const entry: CacheEntry<T> = {
        data,
        timestamp: now,
        freshUntil: now + CACHE_CONFIG.FRESH_TTL_SECONDS * 1000,
    };

    const redisClient = getRedis();
    if (redisClient) {
        try {
            await redisClient.set(key, entry, { ex: CACHE_CONFIG.TOTAL_TTL_SECONDS });
            console.info(`[cache] stored ${key}`);
        } catch (error) {
            console.error(`[cache] write failed for ${key}; serving fetched data`, error);
        }
    }

    return { data, source: 'fetch', isStale: false };
}

async function populateColdCache<T>(
    redisClient: Redis,
    key: string,
    fetchFn: () => Promise<T>,
): Promise<CacheResult<T>> {
    const deadline = Date.now() + CACHE_CONFIG.COLD_MISS_WAIT_MS;

    while (Date.now() < deadline) {
        const existing = await readEntry<T>(redisClient, key);
        if (existing) return toCacheResult(existing);

        const token = await acquireLock(redisClient, key);
        if (token) {
            try {
                const racedEntry = await readEntry<T>(redisClient, key);
                if (racedEntry) return toCacheResult(racedEntry);

                console.info(`[cache] cold miss lock acquired: ${key}`);
                return await fetchAndCache(key, fetchFn);
            } finally {
                try {
                    await releaseLock(redisClient, key, token);
                } catch (error) {
                    console.error(`[cache] lock release failed for ${key}`, error);
                }
            }
        }

        await sleep(Math.min(CACHE_CONFIG.POLL_INTERVAL_MS, Math.max(0, deadline - Date.now())));
    }

    throw new CachePopulationTimeoutError(key);
}

async function forceRefreshWithLock<T>(
    redisClient: Redis,
    key: string,
    fetchFn: () => Promise<T>,
): Promise<CacheResult<T>> {
    const initialEntry = await readEntry<T>(redisClient, key);
    const initialTimestamp = initialEntry?.timestamp ?? 0;
    const deadline = Date.now() + CACHE_CONFIG.COLD_MISS_WAIT_MS;

    while (Date.now() < deadline) {
        const token = await acquireLock(redisClient, key);
        if (token) {
            try {
                return await fetchAndCache(key, fetchFn);
            } finally {
                try {
                    await releaseLock(redisClient, key, token);
                } catch (error) {
                    console.error(`[cache] lock release failed for ${key}`, error);
                }
            }
        }

        const current = await readEntry<T>(redisClient, key);
        if (current && current.timestamp > initialTimestamp) return toCacheResult(current);
        await sleep(CACHE_CONFIG.POLL_INTERVAL_MS);
    }

    throw new CachePopulationTimeoutError(key);
}

async function triggerBackgroundRefresh<T>(key: string, fetchFn: () => Promise<T>): Promise<void> {
    const redisClient = getRedis();
    if (!redisClient) return;

    let token: string | null = null;
    try {
        token = await acquireLock(redisClient, key);
        if (!token) {
            console.info(`[cache] refresh already running: ${key}`);
            return;
        }

        console.info(`[cache] background refresh started: ${key}`);
        await fetchAndCache(key, fetchFn);
        console.info(`[cache] background refresh finished: ${key}`);
    } catch (error) {
        console.error(`[cache] background refresh failed for ${key}`, error);
    } finally {
        if (token) {
            try {
                await releaseLock(redisClient, key, token);
            } catch (error) {
                console.error(`[cache] lock release failed for ${key}`, error);
            }
        }
    }
}

function scheduleBackgroundRefresh<T>(key: string, fetchFn: () => Promise<T>): void {
    try {
        // Next.js after() is integrated with the platform's post-response lifecycle.
        after(async () => {
            await triggerBackgroundRefresh(key, fetchFn);
        });
    } catch (error) {
        // Outside a request context, rely on the scheduled Cron warmer rather
        // than launching an untracked promise.
        console.error(`[cache] unable to schedule background refresh for ${key}`, error);
    }
}

export async function getWithSWR<T>(
    key: string,
    fetchFn: () => Promise<T>,
    options?: { forceFresh?: boolean },
): Promise<CacheResult<T>> {
    const redisClient = getRedis();

    if (!redisClient) {
        console.warn(`[cache] Redis not configured; fetching directly: ${key}`);
        const data = await fetchFn();
        return { data, source: 'fetch', isStale: false };
    }

    if (options?.forceFresh) {
        // Do not retry fetchFn when an error occurs here: it may be a provider
        // failure, and invoking it again would duplicate the upstream request.
        return forceRefreshWithLock(redisClient, key, fetchFn);
    }

    let cached: CacheEntry<T> | null;
    try {
        cached = await readEntry<T>(redisClient, key);
    } catch (error) {
        console.error(`[cache] read failed for ${key}; fetching directly`, error);
        const data = await fetchFn();
        return { data, source: 'fetch', isStale: false };
    }

    if (cached) {
        const result = toCacheResult(cached);
        if (!result.isStale) {
            console.info(`[cache] HIT fresh: ${key}`);
            return result;
        }

        console.info(`[cache] HIT stale: ${key}`);
        scheduleBackgroundRefresh(key, fetchFn);
        return result;
    }

    console.info(`[cache] MISS: ${key}`);
    // Provider errors propagate once; do not invoke fetchFn a second time.
    // Transient Redis coordination errors also propagate and are observable
    // instead of silently creating a thundering herd.
    return populateColdCache(redisClient, key, fetchFn);
}

export async function invalidateCache(keys: string[]): Promise<number> {
    const redisClient = getRedis();
    if (!redisClient) return 0;

    try {
        let deleted = 0;
        for (const key of keys) deleted += await redisClient.del(key);
        console.info(`[cache] invalidated ${deleted} entries`);
        return deleted;
    } catch (error) {
        console.error('[cache] invalidation failed', error);
        return 0;
    }
}

export function getContestsCacheKey(month?: number, year?: number): string {
    const now = new Date();
    const targetMonth = month !== undefined ? month : now.getMonth();
    const targetYear = year !== undefined ? year : now.getFullYear();
    return `contests:${targetYear}:${targetMonth}`;
}

export function getHackathonsCacheKey(): string {
    return 'hackathons';
}

export function getAllCacheKeys(month?: number, year?: number): string[] {
    return [getContestsCacheKey(month, year), getHackathonsCacheKey()];
}

const RATE_LIMIT_CONFIG = {
    WINDOW_SECONDS: 60,
    MAX_REQUESTS: 3,
    PREFIX: 'ratelimit:refresh:',
} as const;

interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetIn: number;
}

export async function checkRateLimit(identifier: string): Promise<RateLimitResult> {
    const redisClient = getRedis();
    if (!redisClient) {
        return { allowed: true, remaining: RATE_LIMIT_CONFIG.MAX_REQUESTS, resetIn: 0 };
    }

    const key = `${RATE_LIMIT_CONFIG.PREFIX}${identifier}`;
    try {
        const count = await redisClient.incr(key);
        if (count === 1) await redisClient.expire(key, RATE_LIMIT_CONFIG.WINDOW_SECONDS);
        const ttl = await redisClient.ttl(key);
        return {
            allowed: count <= RATE_LIMIT_CONFIG.MAX_REQUESTS,
            remaining: Math.max(0, RATE_LIMIT_CONFIG.MAX_REQUESTS - count),
            resetIn: ttl > 0 ? ttl : RATE_LIMIT_CONFIG.WINDOW_SECONDS,
        };
    } catch (error) {
        console.error('[rate-limit] check failed', error);
        return { allowed: true, remaining: RATE_LIMIT_CONFIG.MAX_REQUESTS, resetIn: 0 };
    }
}

export { getRedis };
