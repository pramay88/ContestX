import { describe, expect, it } from 'vitest';
import { validateContactSubmission } from '@/lib/contact';

const valid = {
  type: 'question' as const,
  name: 'Contest User',
  email: 'user@example.com',
  subject: 'Question about contests',
  message: 'I would like to know more about the contest calendar.',
};

describe('validateContactSubmission', () => {
  it('normalizes surrounding whitespace', () => {
    expect(validateContactSubmission({
      ...valid, name: '  Contest User  ', email: ' user@example.com ',
      subject: ' Question about contests ', message: ' I would like to know more about the contest calendar. ',
    })).toEqual(valid);
  });

  it.each(['', 'x', 'a'.repeat(81)])('rejects invalid name %j', (name) => {
    expect(validateContactSubmission({ ...valid, name })).toBeNull();
  });

  it.each(['', 'ab', 'a'.repeat(121)])('rejects invalid subject %j', (subject) => {
    expect(validateContactSubmission({ ...valid, subject })).toBeNull();
  });

  it.each(['', 'short', 'a'.repeat(2001)])('rejects invalid message length %j', (message) => {
    expect(validateContactSubmission({ ...valid, message })).toBeNull();
  });

  it.each(['not-an-email', 'user@', '@example.com', 'user@example', 'a b@example.com'])('rejects malformed email %j', (email) => {
    expect(validateContactSubmission({ ...valid, email })).toBeNull();
  });

  it('accepts an omitted optional email', () => {
    const { email: _email, ...withoutEmail } = valid;
    expect(validateContactSubmission(withoutEmail)).toMatchObject(withoutEmail);
  });

  it('rejects unsupported submission types and wrong runtime types', () => {
    expect(validateContactSubmission({ ...valid, type: 'support' as never })).toBeNull();
    expect(validateContactSubmission({ ...valid, name: 42 as never })).toBeNull();
    expect(validateContactSubmission(null as never)).toBeNull();
  });
});
