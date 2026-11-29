import { createApi } from '@forma/api';

import type { Clock } from '@/core/application/Clock';
import { createAuthorizedFetch, type AuthSession } from '@/features/account';
import {
  createSqliteProfileReader,
  createSqliteSettingsRepository,
  SettingsStore,
  type ProfileReader,
} from '@/features/settings';
import { createApiSyncGateway, createSqliteSyncStore, Synchronizer } from '@/features/sync';
import { createSqliteSessionRepository, type SessionRepository } from '@/features/workout';
import { LocalDatabase } from '@/platform/db/LocalDatabase';
import type { OpenDatabase } from '@/platform/db/DatabaseHandle';

export interface ScopeDependencies {
  readonly session: AuthSession;
  readonly clock: Clock;
  readonly baseUrl: string;
  readonly open: (userId: string) => OpenDatabase;
  readonly send: (request: Request) => Promise<Response>;
  readonly timers: {
    after(milliseconds: number, work: () => void): () => void;
    breathe(): Promise<void>;
  };
  readonly watch: (onOpportunity: () => void) => () => void;
  readonly onCrash: (error: unknown) => void;
}

/** Everything that belongs to the person signed in. Another person gets another scope. */
export interface AccountScope {
  readonly userId: string;
  readonly local: LocalDatabase;
  readonly settings: SettingsStore;
  readonly profile: ProfileReader;
  readonly sessions: SessionRepository;
  readonly sync: Synchronizer;
  /** Begins talking to the server; called after the first frame. */
  start(): void;
  close(): void;
  /** Closes and removes the data of this account from the phone. */
  erase(): void;
}

function createSynchronizer(local: LocalDatabase, userId: string, deps: ScopeDependencies) {
  const { session, baseUrl, send, timers, onCrash } = deps;
  const api = createApi({
    baseUrl,
    accessToken: () => session.accessToken(userId),
    fetch: createAuthorizedFetch(session, userId, send),
  });
  return new Synchronizer({
    store: createSqliteSyncStore(local),
    gateway: createApiSyncGateway(api),
    timers,
    random: Math.random,
    onCrash,
  });
}

export function openAccountScope(userId: string, deps: ScopeDependencies): AccountScope {
  const { clock, open, watch } = deps;
  const database = open(userId);
  const local = new LocalDatabase(database.db, clock);
  const settings = new SettingsStore(createSqliteSettingsRepository({ local, userId, clock }));
  const sync = createSynchronizer(local, userId, deps);
  let stopWatching: (() => void) | null = null;

  const release = () => {
    sync.stop();
    settings.close();
    stopWatching?.();
  };

  return {
    userId,
    local,
    settings,
    profile: createSqliteProfileReader(local),
    sessions: createSqliteSessionRepository(local),
    sync,
    start() {
      if (stopWatching) return;
      const stopPhone = watch(() => sync.request());
      const stopEdits = local.subscribe(() => sync.edited());
      stopWatching = () => {
        stopPhone();
        stopEdits();
      };
      sync.request();
    },
    close() {
      release();
      database.close();
    },
    erase() {
      release();
      database.erase();
    },
  };
}
