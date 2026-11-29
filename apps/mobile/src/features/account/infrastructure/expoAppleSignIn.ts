import {
  AppleAuthenticationScope,
  signInAsync,
  type AppleAuthenticationCredential,
} from 'expo-apple-authentication';
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';

import { err, ok } from '@/core/domain/Result';

import type { AppleSignIn } from '../application/ports';

const MAX_NAME_LENGTH = 100;
const CANCELLED = 'ERR_REQUEST_CANCELED';

const isCancelled = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === CANCELLED;

/** Apple tells the name only at the very first sign-in. */
const nameOf = ({ fullName }: AppleAuthenticationCredential): string =>
  [fullName?.givenName, fullName?.familyName].filter(Boolean).join(' ').slice(0, MAX_NAME_LENGTH);

async function requestCredential(nonce: string): Promise<AppleAuthenticationCredential> {
  const hashed = await digestStringAsync(CryptoDigestAlgorithm.SHA256, nonce);
  return signInAsync({
    nonce: hashed,
    requestedScopes: [AppleAuthenticationScope.FULL_NAME, AppleAuthenticationScope.EMAIL],
  });
}

export const expoAppleSignIn: AppleSignIn = {
  async request() {
    const nonce = randomUUID();
    try {
      const credential = await requestCredential(nonce);
      const { identityToken, authorizationCode } = credential;
      if (!identityToken || !authorizationCode) return err('AppleFailed');
      return ok({ identityToken, authorizationCode, nonce, fullName: nameOf(credential) });
    } catch (error) {
      return err(isCancelled(error) ? 'Cancelled' : 'AppleFailed');
    }
  },
};
