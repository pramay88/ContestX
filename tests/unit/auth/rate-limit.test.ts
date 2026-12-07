import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getRedisMock } = vi.hoisted(() => ({ getRedisMock: vi.fn() }));
vi.mock('@/lib/cache', () => ({ getRedis: getRedisMock }));

import { enforceRateLimit, getRateLimitIdentifier, rateLimitResponse } from '@/lib/firebase/rate-limit';
import { NextRequest } from 'next/server';

describe('security rate limiter', () => {
  beforeEach(() => { getRedisMock.mockReset(); vi.stubEnv('NODE_ENV', 'test'); });

  it('fails open without Redis outside production', async () => {
    getRedisMock.mockReturnValue(null);
    await expect(enforceRateLimit({ key: 'test', limit: 3, windowSeconds: 60 })).resolves.toEqual({ allowed: true, remaining: 3, resetIn: 0 });
  });

  it('fails closed without Redis in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    getRedisMock.mockReturnValue(null);
    await expect(enforceRateLimit({ key: 'test', limit: 3, windowSeconds: 60 })).resolves.toMatchObject({ allowed: false, reason: 'unavailable', resetIn: 60 });
  });

  it('enforces the fixed window and returns remaining requests', async () => {
    const redis = { incr: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2).mockResolvedValueOnce(3), expire: vi.fn().mockResolvedValue(1), ttl: vi.fn().mockResolvedValue(45) };
    getRedisMock.mockReturnValue(redis);
    const opts = { key: 'contact:ip:hashed', limit: 2, windowSeconds: 60 };
    await expect(enforceRateLimit(opts)).resolves.toMatchObject({ allowed: true, remaining: 1, resetIn: 45 });
    await expect(enforceRateLimit(opts)).resolves.toMatchObject({ allowed: true, remaining: 0, resetIn: 45 });
    await expect(enforceRateLimit(opts)).resolves.toMatchObject({ allowed: false, remaining: 0, resetIn: 45 });
    expect(redis.expire).toHaveBeenCalledTimes(1);
  });

  it('fails closed on Redis errors in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    getRedisMock.mockReturnValue({ incr: vi.fn().mockRejectedValue(new Error('redis offline')) });
    await expect(enforceRateLimit({ key: 'test', limit: 2, windowSeconds: 30 })).resolves.toMatchObject({ allowed: false, reason: 'unavailable' });
  });

  it('rejects invalid limiter configuration', async () => {
    getRedisMock.mockReturnValue(null);
    await expect(enforceRateLimit({ key: '', limit: 0, windowSeconds: 0 })).rejects.toThrow('Invalid rate-limit configuration');
  });

  it('hashes the client IP and prefers x-real-ip', () => {
    const a = new NextRequest('https://contestx.example', { headers: { 'x-real-ip': '203.0.113.4', 'x-forwarded-for': '198.51.100.1' } });
    const b = new NextRequest('https://contestx.example', { headers: { 'x-real-ip': '203.0.113.4' } });
    expect(getRateLimitIdentifier(a)).toBe(getRateLimitIdentifier(b));
    expect(getRateLimitIdentifier(a)).not.toContain('203.0.113.4');
  });

  it('returns standard retry headers for rate-limit responses', async () => {
    const response = rateLimitResponse({ allowed: false, remaining: 0, resetIn: 17 });
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('17');
    expect(response.headers.get('x-ratelimit-remaining')).toBe('0');
  });
});
