import type { ApiClient } from '@forma/api';

import { err, ok, type Result } from '@/core/domain/Result';

import type { AccountGateway, AppleCredential, GatewayError } from '../application/ports';

const UNAUTHORIZED = 401;
const TOO_MANY_REQUESTS = 429;

const bodyOf = (credential: AppleCredential) => ({
  identity_token: credential.identityToken,
  authorization_code: credential.authorizationCode,
  nonce: credential.nonce,
  full_name: credential.fullName,
  device_name: '',
});

const isRefusal = (status: number): boolean =>
  status >= 400 && status < 500 && status !== TOO_MANY_REQUESTS;

async function unlessOffline<T>(
  work: () => Promise<Result<T, GatewayError>>,
): Promise<Result<T, GatewayError>> {
  try {
    return await work();
  } catch {
    return err('Offline');
  }
}

/** Needs a client without renewal of tokens: a refused refresh must not start another one. */
export const createApiAccountGateway = (api: ApiClient): AccountGateway => ({
  signIn: (credential) =>
    unlessOffline(async () => {
      const { data, response } = await api.POST('/api/v1/auth/apple', { body: bodyOf(credential) });
      if (!data) return err(isRefusal(response.status) ? 'Refused' : 'ServerFailed');
      const { access, refresh, user, is_new: isNew } = data;
      return ok({
        account: { userId: user.id, displayName: user.display_name, isNew },
        tokens: { access, refresh },
      });
    }),

  refresh: (token) =>
    unlessOffline(async () => {
      const body = { refresh: token };
      const { data, response } = await api.POST('/api/v1/auth/refresh', { body });
      if (!data) return err(response.status === UNAUTHORIZED ? 'Refused' : 'ServerFailed');
      // A captive portal answers 200 as well; its page must not replace the tokens.
      if (!data.access || !data.refresh) return err('ServerFailed');
      return ok({ access: data.access, refresh: data.refresh });
    }),

  async signOut(accessToken) {
    const headers = { Authorization: `Bearer ${accessToken}` };
    // Best effort: without a connection the server ends the session when its token expires.
    await api.POST('/api/v1/auth/logout', { headers }).catch(() => undefined);
  },
});
