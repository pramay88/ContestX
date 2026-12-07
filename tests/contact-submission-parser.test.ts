import { describe, expect, it } from "vitest";
import { parseContactSubmission } from "@/lib/contact";

const valid = {
  id: "submission-1",
  type: "feedback",
  name: "Contest User",
  email: "user@example.com",
  subject: "A useful suggestion",
  message: "This is a sufficiently long contact message.",
  createdAt: "2026-12-06T10:00:00.000Z",
  status: "in_progress",
};

describe("parseContactSubmission", () => {
  it("accepts an object returned already-decoded by Redis", () => {
    expect(parseContactSubmission(valid)).toEqual(valid);
  });

  it("accepts a legacy JSON string", () => {
    expect(parseContactSubmission(JSON.stringify(valid))).toEqual(valid);
  });

  it("defaults an absent or invalid status to new", () => {
    expect(parseContactSubmission({ ...valid, status: "unexpected" })?.status).toBe("new");
    const { status: _status, ...legacy } = valid;
    expect(parseContactSubmission(legacy)?.status).toBe("new");
  });

  it("rejects malformed JSON and non-object values without throwing", () => {
    expect(parseContactSubmission("{not-json")).toBeNull();
    expect(parseContactSubmission("[object Object]")).toBeNull();
    expect(parseContactSubmission(null)).toBeNull();
    expect(parseContactSubmission([])).toBeNull();
  });

  it("rejects records with missing required fields or invalid dates", () => {
    expect(parseContactSubmission({ ...valid, id: undefined })).toBeNull();
    expect(parseContactSubmission({ ...valid, createdAt: "not-a-date" })).toBeNull();
  });
});

describe('parseContactSubmission adversarial inputs', () => {
  it.each([undefined, 0, 42, true, {}, [], 'null', '42', '"text"'])('rejects non-record values %j', (value) => {
    expect(parseContactSubmission(value)).toBeNull();
  });

  it('rejects empty and oversized IDs', () => {
    expect(parseContactSubmission({ ...valid, id: '' })).toBeNull();
    expect(parseContactSubmission({ ...valid, id: 'x'.repeat(81) })).toBeNull();
  });

  it('rejects unsupported types and incorrect required field types', () => {
    expect(parseContactSubmission({ ...valid, type: 'other' })).toBeNull();
    expect(parseContactSubmission({ ...valid, message: 123 })).toBeNull();
    expect(parseContactSubmission({ ...valid, createdAt: 123 })).toBeNull();
  });

  it('does not trust invalid email or status values as typed data', () => {
    expect(parseContactSubmission({ ...valid, email: 123 })?.email).toBeUndefined();
    expect(parseContactSubmission({ ...valid, status: '__proto__' })?.status).toBe('new');
  });
});
