import { afterEach, vi } from 'vitest';

// The package intentionally throws when imported from client bundles. These tests
// exercise server-only modules in Vitest's Node environment, so treat the marker as a no-op.
vi.mock('server-only', () => ({}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
