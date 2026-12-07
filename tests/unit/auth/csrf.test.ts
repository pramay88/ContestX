import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { assertSameOrigin, createCsrfToken, verifyCsrf } from '@/lib/firebase/csrf';

const origin = 'https://contestx.example';

describe('CSRF protection', () => {
  it('creates a 256-bit hex token', () => {
    const token = createCsrfToken();
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(createCsrfToken()).not.toBe(token);
  });

  it('accepts only an exact same-origin origin header', () => {
    expect(assertSameOrigin(new NextRequest(`${origin}/api`, { headers: { origin } }))).toBe(true);
    expect(assertSameOrigin(new NextRequest(`${origin}/api`, { headers: { origin: 'https://evil.example' } }))).toBe(false);
    expect(assertSameOrigin(new NextRequest(`${origin}/api`))).toBe(false);
    expect(assertSameOrigin(new NextRequest(`${origin}/api`, { headers: { origin: 'not a url' } }))).toBe(false);
    expect(assertSameOrigin(new NextRequest(`${origin}/api`, { headers: { origin: `${origin}.evil.example` } }))).toBe(false);
  });

  it('requires matching valid cookie and header tokens', () => {
    const token = 'a'.repeat(64);
    const request = (cookie: string, header: string) => new NextRequest(`${origin}/api`, {
      headers: { cookie: `cx_csrf=${cookie}`, 'x-csrf-token': header },
    });
    expect(verifyCsrf(request(token, token))).toBe(true);
    expect(verifyCsrf(request(token, 'b'.repeat(64)))).toBe(false);
    expect(verifyCsrf(request('short', 'short'))).toBe(false);
    expect(verifyCsrf(request(token, ''))).toBe(false);
  });
});
