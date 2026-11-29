import { err, ok } from '@/core/domain/Result';

import { createFakeGateway, signedIn } from '../testing/fakes';
import type { AppleCredential } from './ports';
import { createSignIn, type SignInDependencies } from './signIn';

const credential: AppleCredential = {
  identityToken: 'identity',
  authorizationCode: 'code',
  nonce: 'a-nonce-that-is-long-enough',
  fullName: 'Ada L',
};

function setUp(changes: Partial<SignInDependencies> = {}) {
  const received: AppleCredential[] = [];
  const signIn = createSignIn({
    apple: { request: () => Promise.resolve(ok(credential)) },
    gateway: {
      ...createFakeGateway().gateway,
      signIn: (given) => {
        received.push(given);
        return Promise.resolve(ok(signedIn()));
      },
    },
    ...changes,
  });
  return { signIn, received };
}

describe('signIn', () => {
  it('exchanges the Apple credential for an account and tokens', async () => {
    const { signIn, received } = setUp();
    expect(await signIn()).toEqual(ok(signedIn()));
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
    const { signIn } = setUp({ gateway: createFakeGateway().gateway });
    expect(await signIn()).toEqual(err('Offline'));
  });

  it('asks Apple once however often the button is touched, and again afterwards', async () => {
    const answers: ((result: ReturnType<typeof ok<AppleCredential>>) => void)[] = [];
    const request = jest.fn(
      () => new Promise<ReturnType<typeof ok<AppleCredential>>>((resolve) => answers.push(resolve)),
    );
    const { signIn } = setUp({ apple: { request } });
    const both = Promise.all([signIn(), signIn()]);
    expect(request).toHaveBeenCalledTimes(1);
    answers.forEach((answer) => answer(ok(credential)));
    expect(await both).toEqual([ok(signedIn()), ok(signedIn())]);
    void signIn();
    expect(request).toHaveBeenCalledTimes(2);
  });
});
