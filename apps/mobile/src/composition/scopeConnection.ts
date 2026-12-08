import { createApi, type ApiClient } from '@forma/api';

import { createAuthorizedFetch, type AuthSession } from '@/features/account';
import { createApiSyncGateway, createSqliteSyncStore, Synchronizer } from '@/features/sync';
import { createTotalsAfterPull } from '@/features/workout';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

/** What talking to the server needs; the account scope brings it. */
export interface ConnectionDependencies {
  readonly session: AuthSession;
  readonly baseUrl: string;
  readonly send: (request: Request) => Promise<Response>;
  readonly timers: {
    after(milliseconds: number, work: () => void): () => void;
    breathe(): Promise<void>;
  };
  readonly onCrash: (error: unknown) => void;
}

/** The API of one account: its own token, renewed when it runs out. */
export function createScopeApi(userId: string, { session, baseUrl, send }: ConnectionDependencies) {
  return createApi({
    baseUrl,
    accessToken: () => session.accessToken(userId),
    fetch: createAuthorizedFetch(session, userId, send),
  });
}

export function createSynchronizer(
  local: LocalDatabase,
  api: ApiClient,
  deps: ConnectionDependencies,
) {
  const { timers, onCrash } = deps;
  return new Synchronizer({
    store: createSqliteSyncStore(local, { onApplied: createTotalsAfterPull(local) }),
    gateway: createApiSyncGateway(api),
    timers,
    random: Math.random,
    onCrash,
  });
}
