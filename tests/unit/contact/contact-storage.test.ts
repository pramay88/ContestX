import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getRedisMock } = vi.hoisted(() => ({ getRedisMock: vi.fn() }));
vi.mock('@/lib/cache', () => ({ getRedis: getRedisMock }));

import {
  getContactSubmissionStats,
  parseContactSubmission,
  storeContactSubmission,
  updateContactSubmissionStatus,
} from '@/lib/contact';

const validSubmission = {
  type: 'question' as const,
  name: 'Contest User',
  email: 'user@example.com',
  subject: 'A question',
  message: 'A sufficiently long message.',
};

const stored = (overrides: Record<string, unknown> = {}) => ({
  id: 'submission-1', type: 'question', name: 'Contest User',
  email: 'user@example.com', subject: 'A question',
  message: 'A sufficiently long message.', createdAt: '2026-12-07T10:00:00.000Z', status: 'new',
  ...overrides,
});

describe('contact submission storage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getRedisMock.mockReturnValue({
      lpush: vi.fn().mockResolvedValue(1),
      ltrim: vi.fn().mockResolvedValue('OK'),
      incr: vi.fn().mockResolvedValue(1),
      get: vi.fn().mockResolvedValue(12),
      lrange: vi.fn().mockResolvedValue([JSON.stringify(stored())]),
      hgetall: vi.fn().mockResolvedValue({ 'submission-1': 'resolved' }),
      hset: vi.fn().mockResolvedValue(1),
    });
  });

  it('returns null when Redis is not configured', async () => {
    getRedisMock.mockReturnValue(null);
    await expect(storeContactSubmission(validSubmission)).resolves.toBeNull();
  });

  it('stores a submission, trims the list, and increments the total', async () => {
    const redis = getRedisMock();
    const result = await storeContactSubmission(validSubmission);
    expect(result).toMatchObject({ ...validSubmission, status: 'new' });
    expect(result?.id).toBeTruthy();
    expect(Number.isNaN(Date.parse(result!.createdAt))).toBe(false);
    expect(redis.lpush).toHaveBeenCalledWith('contact:submissions', expect.any(String));
    expect(JSON.parse(redis.lpush.mock.calls[0][1])).toMatchObject(validSubmission);
    expect(redis.ltrim).toHaveBeenCalledWith('contact:submissions', 0, 199);
    expect(redis.incr).toHaveBeenCalledWith('contact:submissions:count');
  });

  it('propagates storage failures rather than reporting a successful write', async () => {
    getRedisMock().lpush.mockRejectedValue(new Error('Redis unavailable'));
    await expect(storeContactSubmission(validSubmission)).rejects.toThrow('Redis unavailable');
  });

  it('returns empty stats when Redis is not configured', async () => {
    getRedisMock.mockReturnValue(null);
    await expect(getContactSubmissionStats()).resolves.toEqual({ total: 0, recent: [] });
  });

  it('parses recent entries and overlays valid status metadata', async () => {
    const redis = getRedisMock();
    redis.get.mockResolvedValue('14');
    redis.lrange.mockResolvedValue([
      JSON.stringify(stored()),
      stored({ id: 'submission-2', status: 'in_progress' }),
      '{bad json',
      { unexpected: true },
    ]);
    redis.hgetall.mockResolvedValue({ 'submission-1': 'resolved', 'submission-2': 'invalid' });

    const result = await getContactSubmissionStats();
    expect(result.total).toBe(14);
    expect(result.recent).toHaveLength(2);
    expect(result.recent[0]).toMatchObject({ id: 'submission-1', status: 'resolved' });
    expect(result.recent[1]).toMatchObject({ id: 'submission-2', status: 'in_progress' });
  });

  it('uses zero total and submission status when Redis returns null metadata', async () => {
    const redis = getRedisMock();
    redis.get.mockResolvedValue(null);
    redis.lrange.mockResolvedValue([stored({ status: 'resolved' })]);
    redis.hgetall.mockResolvedValue(null);
    await expect(getContactSubmissionStats()).resolves.toMatchObject({
      total: 0,
      recent: [{ id: 'submission-1', status: 'resolved' }],
    });
  });

  it('propagates stats read failures', async () => {
    getRedisMock().lrange.mockRejectedValue(new Error('Redis read failed'));
    await expect(getContactSubmissionStats()).rejects.toThrow('Redis read failed');
  });

  it('rejects invalid IDs, statuses, and missing Redis before reading', async () => {
    const redis = getRedisMock();
    await expect(updateContactSubmissionStatus('', 'resolved')).resolves.toBe(false);
    await expect(updateContactSubmissionStatus('x'.repeat(81), 'resolved')).resolves.toBe(false);
    await expect(updateContactSubmissionStatus('submission-1', 'invalid' as never)).resolves.toBe(false);
    getRedisMock.mockReturnValue(null);
    await expect(updateContactSubmissionStatus('submission-1', 'resolved')).resolves.toBe(false);
    expect(redis.lrange).not.toHaveBeenCalled();
  });

  it('updates status only when the submission exists', async () => {
    const redis = getRedisMock();
    await expect(updateContactSubmissionStatus('submission-1', 'in_progress')).resolves.toBe(true);
    expect(redis.hset).toHaveBeenCalledWith('contact:submissions:statuses', { 'submission-1': 'in_progress' });
    redis.lrange.mockResolvedValue([stored({ id: 'another-id' })]);
    await expect(updateContactSubmissionStatus('missing', 'resolved')).resolves.toBe(false);
    expect(redis.hset).toHaveBeenCalledTimes(1);
  });

  it('propagates Redis failures while checking or updating status', async () => {
    const redis = getRedisMock();
    redis.lrange.mockRejectedValueOnce(new Error('list unavailable'));
    await expect(updateContactSubmissionStatus('submission-1', 'resolved')).rejects.toThrow('list unavailable');
    redis.lrange.mockResolvedValue([stored()]);
    redis.hset.mockRejectedValue(new Error('hash unavailable'));
    await expect(updateContactSubmissionStatus('submission-1', 'resolved')).rejects.toThrow('hash unavailable');
  });
});

// parseContactSubmission is intentionally tolerant of legacy storage formats.
describe('parseContactSubmission', () => {
  it('normalizes unknown statuses to new and ignores non-string optional email', () => {
    expect(parseContactSubmission(stored({ status: 'archived', email: 42 }))).toMatchObject({ status: 'new' });
  });

  it('rejects malformed dates and oversized or empty identifiers', () => {
    expect(parseContactSubmission(stored({ createdAt: 'not-a-date' }))).toBeNull();
    expect(parseContactSubmission(stored({ id: '' }))).toBeNull();
    expect(parseContactSubmission(stored({ id: 'x'.repeat(81) }))).toBeNull();
  });
});
