import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { getCachedContestsMock } = vi.hoisted(() => ({ getCachedContestsMock: vi.fn() }));
vi.mock('@/features/contests/services/contest-queries.service', () => ({ getCachedContests: getCachedContestsMock }));
import { GET } from '@/app/api/contests/route';

const call = (query = '') => GET(new NextRequest(`https://contestx.example/api/contests${query}`));

describe('GET /api/contests query contract', () => {
  beforeEach(() => {
    getCachedContestsMock.mockReset().mockResolvedValue({ data: [], source: 'cache', isStale: false });
  });

  it.each(['0', '13', '-1', '1.5', 'abc', '2abc', ''])('rejects invalid month %j', async (month) => {
    const response = await call(`?month=${encodeURIComponent(month)}`);
    expect(response.status).toBe(400);
    expect(getCachedContestsMock).not.toHaveBeenCalled();
  });

  it.each(['abc', '2026x', '1999', '2101', '1.5'])('rejects invalid year %j', async (year) => {
    const response = await call(`?year=${encodeURIComponent(year)}`);
    expect(response.status).toBe(400);
    expect(getCachedContestsMock).not.toHaveBeenCalled();
  });

  it('accepts valid boundary months and converts them to zero-indexed values', async () => {
    expect((await call('?month=1&year=2000')).status).toBe(200);
    expect(getCachedContestsMock).toHaveBeenLastCalledWith(0, 2000);
    expect((await call('?month=12&year=2100')).status).toBe(200);
    expect(getCachedContestsMock).toHaveBeenLastCalledWith(11, 2100);
  });

  it('allows omitted period parameters to use service defaults', async () => {
    expect((await call()).status).toBe(200);
    expect(getCachedContestsMock).toHaveBeenCalledWith(undefined, undefined);
  });
});
