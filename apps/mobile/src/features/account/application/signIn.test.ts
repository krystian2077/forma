import { err, ok } from '@/core/domain/Result';

import type { AppleCredential } from './ports';
import { createSignIn, type SignInDependencies } from './signIn';

const credential: AppleCredential = {
  identityToken: 'identity',
  authorizationCode: 'code',
  nonce: 'a-nonce-that-is-long-enough',
  fullName: 'Ada L',
};
const session = {
  account: { userId: 'user', displayName: 'Ada L', isNew: true },
  tokens: { access: 'access', refresh: 'refresh' },
};

function setUp(changes: Partial<SignInDependencies> = {}) {
  const received: AppleCredential[] = [];
  const signIn = createSignIn({
    apple: { request: () => Promise.resolve(ok(credential)) },
    gateway: {
      signIn: (given) => {
        received.push(given);
        return Promise.resolve(ok(session));
      },
    },
    ...changes,
  });
  return { signIn, received };
}

describe('signIn', () => {
  it('exchanges the Apple credential for an account and tokens', async () => {
    const { signIn, received } = setUp();
    expect(await signIn()).toEqual(ok(session));
    expect(received).toEqual([credential]);
  });

  it('does not call the server when the person cancels', async () => {
    const { signIn, received } = setUp({
      apple: { request: () => Promise.resolve(err('Cancelled')) },
    });
    expect(await signIn()).toEqual(err('Cancelled'));
    expect(received).toEqual([]);
  });

  it('passes on the failure of the server', async () => {
    const { signIn } = setUp({ gateway: { signIn: () => Promise.resolve(err('Offline')) } });
    expect(await signIn()).toEqual(err('Offline'));
  });
});
