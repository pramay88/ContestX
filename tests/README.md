# ContestX test strategy

This repository uses Vitest for deterministic unit/API tests and Playwright for browser journeys.

## Commands

```bash
npm test                    # all Vitest unit + integration tests
npm run test:unit           # unit tests only
npm run test:integration    # API integration tests
npm run test:watch          # watch mode
npm run test:coverage       # V8 coverage (install @vitest/coverage-v8)
npx playwright install      # install browser binaries once
npm run test:e2e            # browser tests; starts Next dev server automatically
npm run test:e2e:ui         # Playwright UI mode
npm run test:all            # Vitest followed by Playwright
```

## Test layers

- `unit/`: pure validation, CSRF utilities, rate-limit behaviour and API query contracts.
- `integration/api/`: route handlers with Firebase, Redis and service boundaries mocked. These verify HTTP status, body, headers and call ordering without production services.
- `e2e/`: browser smoke journeys against the local Next.js app. These do not authenticate against real Firebase and should not use production data.
- `mocks/`: deterministic test doubles. The Upstash fake is process-local and is **not** a substitute for distributed Redis integration tests.

## Environment

Vitest tests should not require `.env` secrets. The Playwright dev server may render pages with optional integrations unavailable; provide safe local test values only when a page requires them. Never copy production Firebase service-account keys or Redis tokens into CI.

For full integration confidence, run separate opt-in jobs against:

1. Firebase Emulator Suite for Auth token, email verification and session lifecycle behaviour.
2. A dedicated disposable Upstash-compatible Redis instance (or local Redis with a compatible adapter) for Lua lock ownership, expiry and multi-process coordination.

Do not run destructive tests against production Redis or Firebase.

## Known coverage gaps

- End-to-end email verification and Google OAuth require Firebase Emulator or a dedicated test identity provider setup.
- Real Redis lock races require multiple independent clients/processes; the in-memory fake cannot prove distributed correctness.
- Browser selectors in `contact.spec.ts` are intentionally defensive; update them if the UI's accessible submit label changes.
- Admin dashboard mutation E2E requires a test-only admin session fixture; do not bypass production authorization in the application to make tests pass.

## Security assertions

Route tests should assert that unauthorized requests do not reach privileged services, error bodies do not expose provider/Redis details, private responses are `no-store`, and cookie flags are correct for the environment.

## Coverage completion (feature/auth)

The coverage run intentionally measures the security-sensitive API boundary and contact persistence modules:

- `src/app/api/**/route.ts` (excluding the cron warmer, which has its own route suite)
- `src/lib/contact.ts`
- `src/lib/firebase/csrf.ts`
- `src/lib/firebase/rate-limit.ts`

The route tests invoke handlers directly with `NextRequest`; they verify response contracts and authorization branches without starting a Next.js server. Contact persistence tests use a mocked Redis client to cover the current Upstash command contract, including missing Redis, malformed stored records, status overlays, and storage failures. They do not prove transaction atomicity or distributed behaviour against a live Upstash database.

Run the final local verification from the project root:

```bash
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run test:e2e
npm run build
```

Coverage percentages are a diagnostic, not a substitute for meaningful assertions. Do not add global thresholds that force coverage of generated files or unrelated UI code; keep the measured scope explicit and expand it when new security-critical modules are introduced.
