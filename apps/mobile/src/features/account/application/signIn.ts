import type { Result } from '@/core/domain/Result';

import type { AccountGateway, AppleSignIn, SignedIn, SignInError } from './ports';

export interface SignInDependencies {
  readonly apple: AppleSignIn;
  readonly gateway: AccountGateway;
}

export type SignIn = () => Promise<Result<SignedIn, SignInError>>;

export const createSignIn =
  ({ apple, gateway }: SignInDependencies): SignIn =>
  async () => {
    const credential = await apple.request();
    return credential.ok ? gateway.signIn(credential.value) : credential;
  };
