# ContestX tests

Install:
```bash
npm install -D vitest @vitest/coverage-v8
```
Add scripts:
```json
"test": "vitest run",
"test:watch": "vitest",
"test:coverage": "vitest run --coverage"
```
Run `npm test`.

The cache tests use a shared in-memory fake of `@upstash/redis`. They verify the current C1 control flow and concurrency coordination, but they are not a substitute for testing against a dedicated real Upstash database. The fake implements the methods used by the current cache module (`get`, `set NX EX`, `eval`, `del`, `incr`, `expire`, `ttl`).

The tests mock `next/server`'s `after()` and explicitly execute the captured background callback. API route tests mock service boundaries and invoke route handlers directly; they do not start a Next server.

For production-grade distributed Redis verification, configure a dedicated Upstash test database, isolate keys with a unique test prefix, and run a separate opt-in integration suite against it. Do not run destructive tests against production. The Upstash SDK speaks its REST protocol, so a plain local Redis TCP container cannot be used directly without an adapter or alternate Redis client.

The contests route currently maps all exceptions to 500. Once `CachePopulationTimeoutError` is mapped to HTTP 503 with `Retry-After`, add that specific contract test and replace the generic-error expectation.
