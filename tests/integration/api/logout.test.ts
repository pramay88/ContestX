import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { assertSameOrigin, verifyCsrf } = vi.hoisted(() => ({ assertSameOrigin: vi.fn(), verifyCsrf: vi.fn() }));
vi.mock('@/lib/firebase/csrf', () => ({ assertSameOrigin, verifyCsrf }));
import { POST } from '@/app/api/auth/logout/route';

describe('POST /api/auth/logout', () => {
  it('rejects requests without origin and CSRF validation', async () => {
    assertSameOrigin.mockReturnValue(false);
    verifyCsrf.mockReturnValue(false);
    const response = await POST(new NextRequest('https://contestx.example/api/auth/logout', { method: 'POST' }));
    expect(response.status).toBe(403);
  });

  it('clears the HttpOnly session cookie after validation', async () => {
    assertSameOrigin.mockReturnValue(true);
    verifyCsrf.mockReturnValue(true);
    const response = await POST(new NextRequest('https://contestx.example/api/auth/logout', { method: 'POST' }));
    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toContain('cx_session=');
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(response.headers.get('cache-control')).toContain('no-store');
  });
});
