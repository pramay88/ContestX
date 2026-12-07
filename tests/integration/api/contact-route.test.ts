import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  assertSameOrigin: vi.fn(), enforceRateLimit: vi.fn(), getRateLimitIdentifier: vi.fn(),
  rateLimitResponse: vi.fn(), storeContactSubmission: vi.fn(), validateContactSubmission: vi.fn(),
  getContactSubmissionStats: vi.fn(), requireAdmin: vi.fn(),
}));

vi.mock('@/lib/firebase/csrf', () => ({ assertSameOrigin: mocks.assertSameOrigin, verifyCsrf: vi.fn() }));
vi.mock('@/lib/firebase/rate-limit', () => ({ enforceRateLimit: mocks.enforceRateLimit, getRateLimitIdentifier: mocks.getRateLimitIdentifier, rateLimitResponse: mocks.rateLimitResponse }));
vi.mock('@/lib/contact', () => ({ storeContactSubmission: mocks.storeContactSubmission, validateContactSubmission: mocks.validateContactSubmission, getContactSubmissionStats: mocks.getContactSubmissionStats }));
vi.mock('@/lib/firebase/session', () => ({ requireAdmin: mocks.requireAdmin }));

import { POST } from '@/app/api/contact/route';

const valid = { type: 'question', name: 'Contest User', email: 'user@example.com', subject: 'A question', message: 'A sufficiently long message.' };
const request = (body: unknown, headers: Record<string, string> = {}) => new NextRequest('https://contestx.example/api/contact', {
  method: 'POST', headers: { origin: 'https://contestx.example', 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
});

describe('POST /api/contact', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.assertSameOrigin.mockReturnValue(true);
    mocks.enforceRateLimit.mockResolvedValue({ allowed: true, remaining: 4, resetIn: 600 });
    mocks.getRateLimitIdentifier.mockReturnValue('hashed-ip');
    mocks.validateContactSubmission.mockReturnValue(valid);
    mocks.storeContactSubmission.mockResolvedValue({ id: 'submission-1' });
  });

  it('rejects cross-origin submissions', async () => {
    mocks.assertSameOrigin.mockReturnValue(false);
    const response = await POST(request(valid));
    expect(response.status).toBe(403);
    expect(mocks.storeContactSubmission).not.toHaveBeenCalled();
  });

  it('requires JSON content type', async () => {
    const response = await POST(request(valid, { 'content-type': 'text/plain' }));
    expect(response.status).toBe(415);
  });

  it('rejects non-object payloads', async () => {
    const response = await POST(request(['not', 'an', 'object']));
    expect(response.status).toBe(400);
  });

  it('rejects invalid submissions without writing to storage', async () => {
    mocks.validateContactSubmission.mockReturnValue(null);
    const response = await POST(request(valid));
    expect(response.status).toBe(400);
    expect(mocks.storeContactSubmission).not.toHaveBeenCalled();
  });

  it('stores a valid submission and returns 201', async () => {
    const response = await POST(request(valid));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ success: true });
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(mocks.storeContactSubmission).toHaveBeenCalledWith(valid);
  });

  it('returns 503 when contact storage is not configured', async () => {
    mocks.storeContactSubmission.mockResolvedValue(null);
    const response = await POST(request(valid));
    expect(response.status).toBe(503);
  });

  it('returns a generic error when storage fails', async () => {
    mocks.storeContactSubmission.mockRejectedValue(new Error('Redis secret detail'));
    const response = await POST(request(valid));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('Redis secret detail');
  });
});
