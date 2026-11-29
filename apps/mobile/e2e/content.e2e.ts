import { createApi } from '@forma/api';

import { ok } from '@/core/domain/Result';
import { createApiAccountGateway, createSignIn } from '@/features/account';
import { ContentUpdater, createApiContentGateway, createSqliteLibrary } from '@/features/library';
import bundled from '@/platform/content/bundled.json';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { nodeFetch } from './nodeFetch';
import { uuid } from './samples';

const API = process.env['FORMA_E2E_API'] ?? '';
const APPLE = process.env['FORMA_E2E_APPLE'] ?? '';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));

async function signIn(): Promise<string> {
  const gateway = createApiAccountGateway(
    createApi({ baseUrl: API, accessToken: () => undefined, fetch: nodeFetch }),
  );
  const apple = {
    async request() {
      const nonce = uuid();
      const answer = await nodeFetch(new Request(`${APPLE}/identity?nonce=${nonce}`));
      const identityToken = await answer.text();
      return ok({ identityToken, authorizationCode: 'code', nonce, fullName: '' });
    },
  };
  const result = await createSignIn({ apple, gateway })();
  if (!result.ok) throw new Error(result.error);
  return result.value.tokens.access;
}

describe('the library and the live server', () => {
  it('get the whole content, under the ids the app already knows', async () => {
    const token = await signIn();
    const api = createApi({ baseUrl: API, accessToken: () => token, fetch: nodeFetch });
    const { local } = createLocalDatabase();
    const { store, exercises } = createSqliteLibrary(local);
    await new ContentUpdater({
      store,
      gateway: createApiContentGateway(api),
      // Nothing inside the app: everything has to come from the server.
      bundle: () => ({ hash: 'empty', items: () => [] }),
      breathe: () => Promise.resolve(),
      now: () => 0,
    }).run();
    expect(store.version('exercises')).toBeGreaterThan(0);
    expect(store.version('programs')).toBeGreaterThan(0);
    const namesOf = (list: readonly { id: string; name: string }[]) =>
      [...list].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect(namesOf(exercises.all().map(({ id, namePl: name }) => ({ id, name })))).toEqual(
      namesOf(bundled.exercises.map(({ id, data }) => ({ id, name: data.name_pl }))),
    );
  });
});
