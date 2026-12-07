import { vi } from 'vitest';
type Entry = { value: unknown; expiresAt: number | null };
const db = new Map<string, Entry>();

function purge(k: string) {
  const e = db.get(k);
  if (e?.expiresAt !== null && e?.expiresAt !== undefined && e.expiresAt <= Date.now()) db.delete(k);
}

export class FakeRedis {
  constructor(_: unknown) { }

  async get<T>(k: string): Promise<T | null> {
    purge(k);
    return (db.get(k)?.value as T | undefined) ?? null;
  }

  async set(k: string, v: unknown, o?: { ex?: number; nx?: boolean }) {
    purge(k);
    if (o?.nx && db.has(k)) return null;
    db.set(k, { value: v, expiresAt: o?.ex ? Date.now() + o.ex * 1000 : null });
    return 'OK';
  }

  async del(...ks: string[]) {
    let n = 0;
    for (const k of ks) {
      purge(k);
      if (db.delete(k)) n++;
    }
    return n;
  }

  async eval(_: string, ks: string[], args: string[]) {
    const k = ks[0]; purge(k);
    if (db.get(k)?.value === args[0]) {
      db.delete(k); return 1;
    }
    return 0;
  }

  async incr(k: string) {
    purge(k);
    const n = Number(db.get(k)?.value ?? 0) + 1;
    const e = db.get(k);
    db.set(k, { value: n, expiresAt: e?.expiresAt ?? null });
    return n;
  }

  async expire(k: string, s: number) {
    const e = db.get(k);
    if (!e) return 0;
    e.expiresAt = Date.now() + s * 1000; return 1;
  }

  async ttl(k: string) {
    purge(k);
    const e = db.get(k);
    return !e ? -2 : e.expiresAt === null ? -1 : Math.max(0, Math.ceil((e.expiresAt - Date.now()) / 1000));
  }
}

export const clearRedis = () => db.clear();

export const seedRedis = (k: string, v: unknown, ttl = 2100) => db.set(k, { value: v, expiresAt: Date.now() + ttl * 1000 });

export const peekRedis = (k: string) => { purge(k); return db.get(k)?.value; };

vi.mock('@upstash/redis', () => ({ Redis: FakeRedis }));
