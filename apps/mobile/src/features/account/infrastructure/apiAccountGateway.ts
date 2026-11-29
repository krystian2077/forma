import type { ApiClient } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import type { AccountGateway, AppleCredential } from '../application/ports';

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

export const createApiAccountGateway = (api: ApiClient): AccountGateway => ({
  async signIn(credential) {
    try {
      const { data, response } = await api.POST('/api/v1/auth/apple', { body: bodyOf(credential) });
      if (!data) return err(isRefusal(response.status) ? 'Refused' : 'ServerFailed');
      const { access, refresh, user, is_new: isNew } = data;
      return ok({
        account: { userId: user.id, displayName: user.display_name, isNew },
        tokens: { access, refresh },
      });
    } catch {
      return err('Offline');
    }
  },
});
