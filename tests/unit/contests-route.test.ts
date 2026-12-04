
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { getCachedContestsMock } = vi.hoisted(() => ({
    getCachedContestsMock: vi.fn(),
}));

vi.mock('@/features/contests/services/contest-queries.service', () => ({
    getCachedContests: getCachedContestsMock,
}));

import { GET } from '@/app/api/contests/route';

describe('GET /api/contests', () => {
    beforeEach(() => {
        getCachedContestsMock.mockReset();
    });

    it('returns contests and cache headers', async () => {
        getCachedContestsMock.mockResolvedValue({
            data: [{ event: 'Weekly' }],
            source: 'cache',
            isStale: false,
        });

        const request = new NextRequest(
            'http://localhost/api/contests'
        );

        const response = await GET(request);
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body.contests).toHaveLength(1);
        expect(response.headers.get('x-cache-source')).toBe('cache');
    });

    it('converts public month to zero-indexed month', async () => {
        getCachedContestsMock.mockResolvedValue({
            data: [],
            source: 'cache',
            isStale: false,
        });

        const request = new NextRequest(
            'http://localhost/api/contests?month=12&year=2026'
        );

        await GET(request);

        expect(getCachedContestsMock).toHaveBeenCalledWith(11, 2026);
    });

    it('returns 500 for an unhandled service error', async () => {
        getCachedContestsMock.mockRejectedValueOnce(
            new Error('failed')
        );

        const request = new NextRequest(
            'http://localhost:3000/api/contests?month=12&year=2026'
        );

        const response = await GET(request);
        const body = await response.json();

        expect(response.status).toBe(500);
        expect(body.error).toBe('Failed to fetch contests');
    });
});
