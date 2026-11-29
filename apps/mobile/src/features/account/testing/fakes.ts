import { err, ok, type Result } from '@/core/domain/Result';

import type {
  AccountGateway,
  GatewayError,
  SessionStore,
  SignedIn,
  StoredSession,
  Tokens,
} from '../application/ports';

export const signedIn = (userId = 'user', suffix = '0'): SignedIn => ({
  account: { userId, displayName: 'Ada', isNew: false },
  tokens: { access: `access-${suffix}`, refresh: `refresh-${suffix}` },
});

export function createFakeStore(initial: StoredSession | null = null) {
  let saved = initial;
  const store: SessionStore = {
    load: () => saved,
    save: (session) => {
      saved = session;
    },
    clear: () => {
      saved = null;
    },
  };
  return { store, saved: () => saved };
}

/** Hands out numbered tokens; the test decides when and how a refresh ends. */
export function createFakeGateway() {
  const refreshes: string[] = [];
  const signedOut: string[] = [];
  let answer = (): Promise<Result<Tokens, GatewayError>> => {
    const count = refreshes.length;
    return Promise.resolve(ok({ access: `access-${count}`, refresh: `refresh-${count}` }));
  };
  const gateway: AccountGateway = {
    signIn: () => Promise.resolve(err('Offline')),
    refresh: (token) => {
      refreshes.push(token);
      return answer();
    },
    signOut: (token) => {
      signedOut.push(token);
      return Promise.resolve();
    },
  };
  const answerWith = (next: typeof answer) => {
    answer = next;
  };
  return { gateway, refreshes, signedOut, answerWith };
}
