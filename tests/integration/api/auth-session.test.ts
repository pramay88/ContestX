import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  assertSameOrigin: vi.fn(), verifyCsrf: vi.fn(), enforceRateLimit: vi.fn(),
  getRateLimitIdentifier: vi.fn(), rateLimitResponse: vi.fn(),
  verifyIdToken: vi.fn(), createSessionCookie: vi.fn(),
}));

vi.mock('@/lib/firebase/csrf', () => ({ assertSameOrigin: mocks.assertSameOrigin, verifyCsrf: mocks.verifyCsrf }));
vi.mock('@/lib/firebase/rate-limit', () => ({
  enforceRateLimit: mocks.enforceRateLimit,
  getRateLimitIdentifier: mocks.getRateLimitIdentifier,
  rateLimitResponse: mocks.rateLimitResponse,
}));
vi.mock('@/lib/firebase/admin', () => ({ getFirebaseAdminAuth: () => ({ verifyIdToken: mocks.verifyIdToken, createSessionCookie: mocks.createSessionCookie }) }));

import { POST } from '@/app/api/auth/session/route';

const makeRequest = (body: unknown, headers: Record<string, string> = {}) => new NextRequest('https://contestx.example/api/auth/session', {
  method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
});

describe('POST /api/auth/session', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.assertSameOrigin.mockReturnValue(true);
    mocks.verifyCsrf.mockReturnValue(true);
    mocks.enforceRateLimit.mockResolvedValue({ allowed: true, remaining: 14, resetIn: 60 });
    mocks.getRateLimitIdentifier.mockReturnValue('ip-hash');
    mocks.verifyIdToken.mockResolvedValue({ uid: 'user-1', email_verified: true });
    mocks.createSessionCookie.mockResolvedValue('signed-session-cookie');
  });

  it('rejects cross-origin or invalid CSRF requests before Firebase work', async () => {
    mocks.assertSameOrigin.mockReturnValue(false);
    const response = await POST(makeRequest({ idToken: 'valid-token' }));
    expect(response.status).toBe(403);
    expect(mocks.enforceRateLimit).not.toHaveBeenCalled();
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it('rejects requests blocked by the rate limiter', async () => {
    const blocked = new Response(JSON.stringify({ error: 'Too many requests' }), { status: 429 });
    mocks.enforceRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetIn: 60 });
    mocks.rateLimitResponse.mockReturnValue(blocked);
    const response = await POST(makeRequest({ idToken: 'valid-token' }));
    expect(response.status).toBe(429);
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it('rejects malformed token payloads', async () => {
    const response = await POST(makeRequest({ idToken: '' }));
    expect(response.status).toBe(400);
    expect(mocks.verifyIdToken).not.toHaveBeenCalled();
  });

  it('rejects oversized and malformed JSON request bodies', async () => {
    const oversized = new NextRequest('https://contestx.example/api/auth/session', {
      method: 'POST', headers: { origin: 'https://contestx.example', 'content-type': 'application/json', 'content-length': '20000' }, body: JSON.stringify({ idToken: 'valid-token' }),
    });
    expect((await POST(oversized)).status).toBe(413);
    const malformed = new NextRequest('https://contestx.example/api/auth/session', {
      method: 'POST', headers: { origin: 'https://contestx.example', 'content-type': 'application/json' }, body: '{',
    });
    expect((await POST(malformed)).status).toBe(400);
  });

  it('rejects a missing or oversized ID token', async () => {
    expect((await POST(makeRequest({}))).status).toBe(400);
    expect((await POST(makeRequest({ idToken: 'x'.repeat(12_001) }))).status).toBe(400);
  });

  it('requires a verified email before creating a session', async () => {
    mocks.verifyIdToken.mockResolvedValue({ uid: 'user-1', email_verified: false });
    const response = await POST(makeRequest({ idToken: 'valid-token' }));
    expect(response.status).toBe(403);
    expect(mocks.createSessionCookie).not.toHaveBeenCalled();
  });

  it('creates a no-store session cookie for a verified identity', async () => {
    const response = await POST(makeRequest({ idToken: 'valid-token' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('set-cookie')).toContain('cx_session=signed-session-cookie');
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(mocks.createSessionCookie).toHaveBeenCalledWith('valid-token', { expiresIn: 5 * 24 * 60 * 60 * 1000 });
  });

  it('does not expose Firebase verification details', async () => {
    mocks.verifyIdToken.mockRejectedValue(new Error('sensitive Firebase detail'));
    const response = await POST(makeRequest({ idToken: 'bad-token' }));
    expect(response.status).toBe(401);
    expect(await response.text()).not.toContain('sensitive Firebase detail');
  });
});
