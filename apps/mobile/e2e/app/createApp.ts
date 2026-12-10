// The composition root of the build for Maestro (`FORMA_E2E=1`, ADR 0059): the real app on a
// simulator, entering as a local person without Apple and without a server.
import { composeApp, type App } from '@/composition/createApp';
import { ok } from '@/core/domain/Result';

export type { App };

const PERSON = '6a1f4e2c-0b7d-5c3e-9f81-2d4b6c8e0a17';

export function createApp(): App {
  return composeApp({
    // Nothing answers here: synchronization waits, as it does offline.
    baseUrl: 'http://e2e.invalid',
    signIn: () =>
      Promise.resolve(
        ok({
          account: { userId: PERSON, displayName: '', isNew: true },
          tokens: { access: 'e2e', refresh: 'e2e' },
        }),
      ),
  });
}
