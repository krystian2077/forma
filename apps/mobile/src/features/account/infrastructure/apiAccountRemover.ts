import type { ApiClient } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import type { AccountRemover } from '../application/ports';

const UNAUTHORIZED = 401;

/** Needs a client that renews tokens: somebody may come here after weeks offline. */
export const createApiAccountRemover = (api: ApiClient): AccountRemover => ({
  async remove() {
    try {
      const { response } = await api.DELETE('/api/v1/account');
      if (response.ok) return ok(null);
      return err(response.status === UNAUTHORIZED ? 'Refused' : 'ServerFailed');
    } catch {
      return err('Offline');
    }
  },
});
