import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ createCsrfToken: vi.fn(), CSRF_COOKIE_NAME: 'cx_csrf' }));
vi.mock('@/lib/firebase/csrf', () => mocks);
import { GET } from '@/app/api/auth/csrf/route';

describe('GET /api/auth/csrf', () => {
  it('creates a CSRF cookie and disables caching', async () => {
    mocks.createCsrfToken.mockReturnValue('a'.repeat(64));
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(response.headers.get('cache-control')).toBe('no-store, max-age=0');
    const cookie = response.cookies.get('cx_csrf');
    expect(cookie?.value).toBe('a'.repeat(64));
    expect(cookie?.httpOnly).toBe(false);
    expect(cookie?.sameSite).toBe('strict');
    expect(cookie?.path).toBe('/');
    expect(cookie?.maxAge).toBe(600);
  });

  it('sets Secure on the cookie in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    mocks.createCsrfToken.mockReturnValue('b'.repeat(64));
    const response = await GET();
    expect(response.cookies.get('cx_csrf')?.secure).toBe(true);
  });
});
