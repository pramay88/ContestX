
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const {
    refreshContestsCacheMock,
    getCurrentContestPeriodMock,
} = vi.hoisted(() => ({
    refreshContestsCacheMock: vi.fn(),
    getCurrentContestPeriodMock: vi.fn(),
}));

vi.mock('@/features/contests/services/contest-queries.service', () => ({
    getCachedContests: vi.fn(),
    refreshContestsCache: refreshContestsCacheMock,
}));

vi.mock('@/features/contests/services/home-stats.service', () => ({
    getCurrentContestPeriod: getCurrentContestPeriodMock,
}));

describe('GET /api/cron/warm-contests', () => {
    beforeEach(() => {
        refreshContestsCacheMock.mockReset();
        getCurrentContestPeriodMock.mockReset();

        vi.stubEnv('CRON_SECRET', 'cron-secret');
    });

    it('rejects missing auth', async () => {
        const { GET } = await import(
            '@/app/api/cron/warm-contests/route'
        );

        const response = await GET(
            new NextRequest(
                'http://localhost/api/cron/warm-contests'
            )
        );

        expect(response.status).toBe(401);
        expect(refreshContestsCacheMock).not.toHaveBeenCalled();
    });

    it('rejects incorrect auth', async () => {
        const { GET } = await import(
            '@/app/api/cron/warm-contests/route'
        );

        const response = await GET(
            new NextRequest(
                'http://localhost/api/cron/warm-contests',
                {
                    headers: {
                        authorization: 'Bearer wrong',
                    },
                }
            )
        );

        expect(response.status).toBe(401);
        expect(refreshContestsCacheMock).not.toHaveBeenCalled();
    });

    it('warms current period with valid auth', async () => {
        getCurrentContestPeriodMock.mockReturnValue({
            month: 11,
            year: 2026,
        });

        refreshContestsCacheMock.mockResolvedValue({
            cacheKey: 'contests:2026:11',
            invalidated: 1,
            rebuilt: ['contests:2026:11'],
        });

        const { GET } = await import(
            '@/app/api/cron/warm-contests/route'
        );

        const response = await GET(
            new NextRequest(
                'http://localhost/api/cron/warm-contests',
                {
                    headers: {
                        authorization: 'Bearer cron-secret',
                    },
                }
            )
        );

        const body = await response.json();

        expect(response.status).toBe(200);

        expect(refreshContestsCacheMock).toHaveBeenCalledWith(
            11,
            2026,
            true
        );

        expect(body.period).toEqual({
            month: 12,
            year: 2026,
        });

        expect(response.headers.get('cache-control')).toBe('no-store');
    });

    it('hides internal errors', async () => {
        getCurrentContestPeriodMock.mockReturnValue({
            month: 11,
            year: 2026,
        });

        refreshContestsCacheMock.mockRejectedValue(
            new Error('secret detail')
        );

        const { GET } = await import(
            '@/app/api/cron/warm-contests/route'
        );

        const response = await GET(
            new NextRequest(
                'http://localhost/api/cron/warm-contests',
                {
                    headers: {
                        authorization: 'Bearer cron-secret',
                    },
                }
            )
        );

        expect(response.status).toBe(500);
        expect(await response.text()).not.toContain('secret detail');
    });
});
