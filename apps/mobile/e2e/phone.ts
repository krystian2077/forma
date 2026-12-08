import { createApi } from '@forma/api';

import { openAccountScope } from '@/composition/AccountScope';
import { ok } from '@/core/domain/Result';
import { AuthSession, createApiAccountGateway, createSignIn } from '@/features/account';
import { createFakeStore } from '@/features/account/testing/fakes';
import { appBundle } from '@/features/library';
import { createFakePhotoFiles, createFakePicker } from '@/features/profile/testing/fakePhotos';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { outbox } from '@/platform/db/schema/sync';
import { phoneTimers } from '@/platform/timers/phoneTimers';

import { nodeFetch } from './nodeFetch';
import { uuid } from './samples';

const API = process.env['FORMA_E2E_API'] ?? '';
export const APPLE = process.env['FORMA_E2E_APPLE'] ?? '';

// Loaded here: a scope that outlives its test could no longer require anything.
const bundle = appBundle();

export const running: (() => void)[] = [];
async function signIn(person: string) {
  const anonymous = createApi({ baseUrl: API, accessToken: () => undefined, fetch: nodeFetch });
  const gateway = createApiAccountGateway(anonymous);
  const apple = {
    async request() {
      const nonce = uuid();
      const url = `${APPLE}/identity?nonce=${nonce}&sub=${person}`;
      const identityToken = await nodeFetch(new Request(url)).then((answer) => answer.text());
      return ok({ identityToken, authorizationCode: person, nonce, fullName: 'Ada' });
    },
  };
  const session = new AuthSession(createFakeStore().store, gateway);
  const result = await createSignIn({ apple, gateway })();
  if (!result.ok) throw new Error(result.error);
  session.start(result.value);
  return { session, userId: result.value.account.userId };
}

/** One person, as many phones as one likes. */
export async function createPhone(person: string) {
  const { session, userId } = await signIn(person);
  const { db } = createLocalDatabase(Date.now());
  let isOnline = true;
  /** Every launch of the app works on the same file. */
  const launch = () => {
    let isAlive = true;
    const scope = openAccountScope(userId, {
      session,
      clock: { now: () => new Date() },
      ids: { next: uuid },
      baseUrl: API,
      open: () => ({ db, close: () => undefined, erase: () => undefined }),
      send: (request) =>
        isOnline ? nodeFetch(request) : Promise.reject(new TypeError('Airplane mode')),
      notifier: {
        isAllowed: () => Promise.resolve(false),
        ask: () => Promise.resolve(false),
        replace: () => Promise.resolve(),
        clear: () => Promise.resolve(),
        ringOnce: () => Promise.resolve(),
        silence: () => Promise.resolve(),
      },
      timers: {
        ...phoneTimers,
        after: (milliseconds, work) => phoneTimers.after(milliseconds, () => isAlive && work()),
      },
      watch: () => () => undefined,
      bundle: () => bundle,
      photos: { files: () => createFakePhotoFiles(), picker: createFakePicker() },
      onCrash: (error) => {
        throw error;
      },
    });
    /** Nobody says goodbye to a killed app: no flush, no close, nothing runs any more. */
    const kill = () => {
      isAlive = false;
      scope.sync.stop();
    };
    running.push(kill);
    return { ...scope, kill };
  };
  const setOnline = (next: boolean) => {
    isOnline = next;
  };
  return { db, userId, launch, setOnline };
}

export async function until(isTrue: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 200 && !isTrue(); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  expect(isTrue()).toBe(true);
}

type App = ReturnType<Awaited<ReturnType<typeof createPhone>>['launch']>;

/** Until what one phone has sent is on the other one. */
export async function reached(from: App, to: App, check: () => boolean): Promise<void> {
  await until(() => from.local.db.select().from(outbox).all().length === 0);
  to.sync.request();
  await until(check);
}
