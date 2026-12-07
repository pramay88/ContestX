import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ getCurrentSession: vi.fn() }));
vi.mock('@/lib/firebase/session', () => ({ getCurrentSession: mocks.getCurrentSession }));
import { GET } from '@/app/api/auth/session-info/route';

describe('GET /api/auth/session-info', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns an anonymous session without caching it', async () => {
    mocks.getCurrentSession.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ authenticated: false, user: null });
    expect(response.headers.get('cache-control')).toBe('no-store, max-age=0');
  });

  it('returns the verified server session for an authenticated user', async () => {
    const session = { uid: 'user-1', email: 'user@example.com', name: 'Contest User', role: 'user' };
    mocks.getCurrentSession.mockResolvedValue(session);
    const response = await GET();
    expect(await response.json()).toEqual({ authenticated: true, user: session });
    expect(mocks.getCurrentSession).toHaveBeenCalledOnce();
    expect(response.headers.get('cache-control')).toContain('no-store');
  });
});
