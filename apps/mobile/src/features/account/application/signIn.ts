import type { Result } from '@/core/domain/Result';

import type { AccountGateway, AppleSignIn, SignedIn, SignInError } from './ports';

export interface SignInDependencies {
  readonly apple: AppleSignIn;
  readonly gateway: AccountGateway;
}

export type SignIn = () => Promise<Result<SignedIn, SignInError>>;

/** A second touch joins the attempt in progress: Apple fails one of two parallel requests. */
export function createSignIn({ apple, gateway }: SignInDependencies): SignIn {
  let running: ReturnType<SignIn> | null = null;

  const attempt: SignIn = async () => {
    const credential = await apple.request();
    return credential.ok ? gateway.signIn(credential.value) : credential;
  };

  return () => {
    running ??= attempt().finally(() => {
      running = null;
    });
    return running;
  };
}
