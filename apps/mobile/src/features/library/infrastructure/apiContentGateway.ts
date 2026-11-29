import type { ApiClient } from '@forma/api';

import { err, ok, type Result } from '@/core/domain/Result';

import type { ContentGateway } from '../application/ports';

/** Why does not matter: the library works without the server and asks again later. */
async function orUnavailable<T>(
  work: () => Promise<Result<T, 'Unavailable'>>,
): Promise<Result<T, 'Unavailable'>> {
  try {
    return await work();
  } catch {
    return err('Unavailable');
  }
}

const PATHS = {
  exercises: '/api/v1/content/exercises',
  programs: '/api/v1/content/programs',
} as const;

export const createApiContentGateway = (api: ApiClient): ContentGateway => ({
  versions: () =>
    orUnavailable(async () => {
      const { data } = await api.GET('/api/v1/content/meta');
      const isComplete = Number.isInteger(data?.exercises) && Number.isInteger(data?.programs);
      return data && isComplete ? ok(data) : err('Unavailable');
    }),

  changesSince: (kind, version) =>
    orUnavailable(async () => {
      const params = { query: { since_version: version } };
      const { data } = await api.GET(PATHS[kind], { params });
      if (!data) return err('Unavailable');
      const items = data.items.map((item) => ({
        id: item.id,
        isRetired: item.is_retired,
        data: { ...item.data },
      }));
      return ok({ version: data.version, items });
    }),
});
