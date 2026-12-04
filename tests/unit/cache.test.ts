
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRedis, seedRedis, peekRedis } from '../mocks/upstash';

const afterJobs: Array<() => Promise<void>> = [];

vi.mock('next/server', () => ({
    after: (fn: () => Promise<void>) => afterJobs.push(fn),
}));

async function cache() {
    vi.resetModules();

    process.env.UPSTASH_REDIS_REST_URL = 'https://test';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'token';

    return import('@/lib/cache');
}

beforeEach(() => {
    clearRedis();
    afterJobs.length = 0;
});

describe('C1 cache', () => {
    it('builds zero-indexed keys', async () => {
        const c = await cache();

        expect(c.getContestsCacheKey(11, 2026)).toBe(
            'contests:2026:11'
        );
    });

    it('serves fresh cache without fetching', async () => {
        const c = await cache();

        seedRedis('k', {
            data: [1],
            timestamp: Date.now(),
            freshUntil: Date.now() + 60000,
        });

        const fn = vi.fn();

        expect(await c.getWithSWR('k', fn)).toMatchObject({
            data: [1],
            source: 'cache',
            isStale: false,
        });

        expect(fn).not.toHaveBeenCalled();
    });

    it('serves stale data and schedules refresh', async () => {
        const c = await cache();

        seedRedis('k', {
            data: ['old'],
            timestamp: 1,
            freshUntil: 1,
        });

        const fn = vi.fn().mockResolvedValue(['new']);

        expect(await c.getWithSWR('k', fn)).toMatchObject({
            data: ['old'],
            isStale: true,
        });

        expect(afterJobs).toHaveLength(1);
        expect(fn).not.toHaveBeenCalled();

        await afterJobs[0]();

        expect(fn).toHaveBeenCalledOnce();
        expect(peekRedis('k')).toMatchObject({
            data: ['new'],
        });
    });

    it('coordinates concurrent cold misses to one provider fetch', async () => {
        const c = await cache();

        let release!: (v: string[]) => void;

        const fn = vi.fn(
            () =>
                new Promise<string[]>((resolve) => {
                    release = resolve;
                })
        );

        const calls = Array.from(
            { length: 20 },
            () => c.getWithSWR('cold', fn)
        );

        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(fn).toHaveBeenCalledOnce();

        release(['shared']);

        const results = await Promise.all(calls);

        expect(results).toHaveLength(20);

        expect(
            results.every((result) => result.data[0] === 'shared')
        ).toBe(true);

        expect(fn).toHaveBeenCalledOnce();
    });

    it('throws population timeout when another owner holds the lock', async () => {
        const c = await cache();

        seedRedis('lock:cache:busy', 'other-token', 60);

        await expect(
            c.getWithSWR('busy', async () => [])
        ).rejects.toBeInstanceOf(c.CachePopulationTimeoutError);
    }, 12000);

    it('does not delete another owner lock after timeout', async () => {
        const c = await cache();

        seedRedis('lock:cache:busy', 'other-token', 60);

        await expect(
            c.getWithSWR('busy', async () => [])
        ).rejects.toBeInstanceOf(c.CachePopulationTimeoutError);

        expect(peekRedis('lock:cache:busy')).toBe('other-token');
    }, 12000);

    it('propagates provider failure without retrying', async () => {
        const c = await cache();

        const fn = vi.fn().mockRejectedValue(
            new Error('provider down')
        );

        await expect(
            c.getWithSWR('fail', fn)
        ).rejects.toThrow('provider down');

        expect(fn).toHaveBeenCalledOnce();
    });

    it('fetches directly when Redis is not configured', async () => {
        const c = await cache();

        vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
        vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');

        const fn = vi.fn().mockResolvedValue([7]);

        expect(await c.getWithSWR('no-redis', fn)).toMatchObject({
            data: [7],
            source: 'fetch',
        });

        expect(fn).toHaveBeenCalledOnce();
    });

    it('force refresh fetches and writes once', async () => {
        const c = await cache();

        const fn = vi.fn().mockResolvedValue(['fresh']);

        expect(
            await c.getWithSWR('force', fn, { forceFresh: true })
        ).toMatchObject({
            data: ['fresh'],
            source: 'fetch',
        });

        expect(fn).toHaveBeenCalledOnce();
    });
});
