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

  it('does not leak storage errors', async () => {
    mocks.updateContactSubmissionStatus.mockRejectedValue(new Error('private Redis error'));
    const response = await PATCH(makeRequest({ status: 'resolved' }), context);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('private Redis error');
  });
});
