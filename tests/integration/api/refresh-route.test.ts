import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  assertSameOrigin: vi.fn(), verifyCsrf: vi.fn(), requireAdmin: vi.fn(),
  refreshContestsCache: vi.fn(), enforceRateLimit: vi.fn(), rateLimitResponse: vi.fn(),
}));
vi.mock('@/lib/firebase/csrf', () => ({ assertSameOrigin: mocks.assertSameOrigin, verifyCsrf: mocks.verifyCsrf }));
vi.mock('@/lib/firebase/session', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('@/features/contests/services/contest-queries.service', () => ({ refreshContestsCache: mocks.refreshContestsCache }));
vi.mock('@/lib/firebase/rate-limit', () => ({ enforceRateLimit: mocks.enforceRateLimit, rateLimitResponse: mocks.rateLimitResponse }));
import { GET, POST } from '@/app/api/refresh/route';

const makeRequest = (path = '/api/refresh', headers: Record<string, string> = {}) => new NextRequest(`https://contestx.example${path}`, {
  method: 'POST', headers: { origin: 'https://contestx.example', ...headers },
});

describe('/api/refresh', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('CACHE_REFRESH_TOKEN', 'secret-token-value');
    mocks.assertSameOrigin.mockReturnValue(true);
    mocks.verifyCsrf.mockReturnValue(true);
    mocks.requireAdmin.mockResolvedValue({ uid: 'admin-1' });
    mocks.enforceRateLimit.mockResolvedValue({ allowed: true, remaining: 2, resetIn: 60 });
    mocks.refreshContestsCache.mockResolvedValue({ invalidated: 3, cacheKey: 'contests:2026:12', rebuilt: true });
  });

  it('rejects requests without automation credentials or a valid admin session', async () => {
    mocks.assertSameOrigin.mockReturnValue(false);
    const response = await POST(makeRequest());
    expect(response.status).toBe(401);
    expect(mocks.requireAdmin).not.toHaveBeenCalled();
    expect(mocks.refreshContestsCache).not.toHaveBeenCalled();
  });

  it('rejects an admin request with invalid CSRF', async () => {
    mocks.verifyCsrf.mockReturnValue(false);
    expect((await POST(makeRequest())).status).toBe(401);
    expect(mocks.requireAdmin).not.toHaveBeenCalled();
  });

  it('returns 401 when the admin session is missing', async () => {
    mocks.requireAdmin.mockRejectedValue(new Error('UNAUTHENTICATED'));
    expect((await POST(makeRequest())).status).toBe(401);
  });

  it('rate limits dashboard refreshes', async () => {
    mocks.enforceRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetIn: 30 });
    mocks.rateLimitResponse.mockReturnValue(new Response('limited', { status: 429 }));
    expect((await POST(makeRequest())).status).toBe(429);
    expect(mocks.refreshContestsCache).not.toHaveBeenCalled();
  });

  it('validates month and year query parameters', async () => {
    expect((await POST(makeRequest('/api/refresh?month=13'))).status).toBe(400);
    expect((await POST(makeRequest('/api/refresh?year=1999'))).status).toBe(400);
    expect(mocks.refreshContestsCache).not.toHaveBeenCalled();
  });

  it('refreshes the requested month for an admin', async () => {
    const response = await POST(makeRequest('/api/refresh?month=12&year=2026&rebuild=true'));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, invalidated: 3, cacheKey: 'contests:2026:12', rebuilt: true });
    expect(mocks.refreshContestsCache).toHaveBeenCalledWith(11, 2026, true);
    expect(response.headers.get('cache-control')).toContain('no-store');
  });

  it('allows a valid automation token without admin CSRF or dashboard rate limiting', async () => {
    const response = await POST(makeRequest('/api/refresh', { authorization: 'Bearer secret-token-value' }));
    expect(response.status).toBe(200);
    expect(mocks.requireAdmin).not.toHaveBeenCalled();
    expect(mocks.enforceRateLimit).not.toHaveBeenCalled();
    expect(mocks.refreshContestsCache).toHaveBeenCalledWith(undefined, undefined, false);
  });

  it('rejects malformed and wrong automation tokens without throwing', async () => {
    mocks.assertSameOrigin.mockReturnValue(false);
    for (const token of ['Bearer wrong', 'Basic secret-token-value', 'Bearer short']) {
      expect((await POST(makeRequest('/api/refresh', { authorization: token }))).status).toBe(401);
    }
  });

  it('returns a safe error when the refresh service fails', async () => {
    mocks.refreshContestsCache.mockRejectedValue(new Error('provider secret detail'));
    const response = await POST(makeRequest());
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('provider secret detail');
  });

  it('does not allow GET to mutate the cache', async () => {
    const response = await GET();
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
    expect(mocks.refreshContestsCache).not.toHaveBeenCalled();
  });
});
