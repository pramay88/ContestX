import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  assertSameOrigin: vi.fn(), verifyCsrf: vi.fn(), requireAdmin: vi.fn(),
  enforceRateLimit: vi.fn(), rateLimitResponse: vi.fn(), updateContactSubmissionStatus: vi.fn(),
}));
vi.mock('@/lib/firebase/csrf', () => ({ assertSameOrigin: mocks.assertSameOrigin, verifyCsrf: mocks.verifyCsrf }));
vi.mock('@/lib/firebase/session', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('@/lib/firebase/rate-limit', () => ({ enforceRateLimit: mocks.enforceRateLimit, rateLimitResponse: mocks.rateLimitResponse }));
vi.mock('@/lib/contact', () => ({ updateContactSubmissionStatus: mocks.updateContactSubmissionStatus }));
import { PATCH } from '@/app/api/admin/contact/[id]/route';

const makeRequest = (body: unknown) => new NextRequest('https://contestx.example/api/admin/contact/submission-1', {
  method: 'PATCH', headers: { origin: 'https://contestx.example', 'content-type': 'application/json' }, body: JSON.stringify(body),
});
const context = { params: Promise.resolve({ id: 'submission-1' }) };

describe('PATCH /api/admin/contact/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.assertSameOrigin.mockReturnValue(true);
    mocks.verifyCsrf.mockReturnValue(true);
    mocks.requireAdmin.mockResolvedValue({ uid: 'admin-1' });
    mocks.enforceRateLimit.mockResolvedValue({ allowed: true, remaining: 59, resetIn: 60 });
    mocks.updateContactSubmissionStatus.mockResolvedValue(true);
  });

  it('rejects requests failing origin/CSRF checks before admin lookup', async () => {
    mocks.verifyCsrf.mockReturnValue(false);
    const response = await PATCH(makeRequest({ status: 'resolved' }), context);
    expect(response.status).toBe(403);
    expect(mocks.requireAdmin).not.toHaveBeenCalled();
  });

  it('rejects unauthenticated and non-admin callers', async () => {
    mocks.requireAdmin.mockRejectedValue(new Error('UNAUTHENTICATED'));
    expect((await PATCH(makeRequest({ status: 'resolved' }), context)).status).toBe(401);
    mocks.requireAdmin.mockRejectedValue(new Error('FORBIDDEN'));
    expect((await PATCH(makeRequest({ status: 'resolved' }), context)).status).toBe(403);
    expect(mocks.updateContactSubmissionStatus).not.toHaveBeenCalled();
  });

  it('rejects invalid statuses before storage mutation', async () => {
    const response = await PATCH(makeRequest({ status: 'deleted' }), context);
    expect(response.status).toBe(400);
    expect(mocks.updateContactSubmissionStatus).not.toHaveBeenCalled();
  });

  it('updates a valid status for an admin', async () => {
    const response = await PATCH(makeRequest({ status: 'in_progress' }), context);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, id: 'submission-1', status: 'in_progress' });
    expect(mocks.updateContactSubmissionStatus).toHaveBeenCalledWith('submission-1', 'in_progress');
  });

  it('returns 404 when the submission does not exist', async () => {
    mocks.updateContactSubmissionStatus.mockResolvedValue(false);
    expect((await PATCH(makeRequest({ status: 'resolved' }), context)).status).toBe(404);
  });

  it('stops when the admin mutation rate limit is reached', async () => {
    mocks.enforceRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetIn: 20 });
    mocks.rateLimitResponse.mockReturnValue(new Response('limited', { status: 429 }));
    expect((await PATCH(makeRequest({ status: 'resolved' }), context)).status).toBe(429);
    expect(mocks.updateContactSubmissionStatus).not.toHaveBeenCalled();
  });

  it('rejects oversized, malformed, and structurally invalid bodies', async () => {
    const oversized = new NextRequest('https://contestx.example/api/admin/contact/submission-1', {
      method: 'PATCH', headers: { origin: 'https://contestx.example', 'content-type': 'application/json', 'content-length': '3000' }, body: JSON.stringify({ status: 'resolved' }),
    });
    expect((await PATCH(oversized, context)).status).toBe(413);
    const malformed = new NextRequest('https://contestx.example/api/admin/contact/submission-1', {
      method: 'PATCH', headers: { origin: 'https://contestx.example', 'content-type': 'application/json' }, body: '{',
    });
    expect((await PATCH(malformed, context)).status).toBe(400);
    expect((await PATCH(makeRequest(null), context)).status).toBe(400);
  });

  it('rejects empty or oversized route IDs', async () => {
    expect((await PATCH(makeRequest({ status: 'resolved' }), { params: Promise.resolve({ id: '' }) })).status).toBe(400);
    expect((await PATCH(makeRequest({ status: 'resolved' }), { params: Promise.resolve({ id: 'x'.repeat(81) }) })).status).toBe(400);
  });

  it('does not leak storage errors', async () => {
    mocks.updateContactSubmissionStatus.mockRejectedValue(new Error('private Redis error'));
    const response = await PATCH(makeRequest({ status: 'resolved' }), context);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('private Redis error');
  });
});
