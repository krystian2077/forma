import { eq, isNull } from 'drizzle-orm';

import type { Clock } from '@/core/application/Clock';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { profile, settings } from '@/platform/db/schema/account';
import { naturalId } from '@/platform/ids/ids';

import type { Locale, ProfileReader } from '../application/ProfileReader';
import type { SettingsRepository } from '../application/SettingsStore';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly userId: string;
  readonly clock: Clock;
}

export function createSqliteSettingsRepository(deps: Dependencies): SettingsRepository {
  const { local, userId, clock } = deps;
  return {
    readAll() {
      const rows = local.db.select().from(settings).where(isNull(settings.deleted_at)).all();
      return new Map(rows.map(({ key, value }) => [key, value]));
    },
    write(key, value) {
      const id = naturalId(userId, 'settings', key);
      const row = local.db.select().from(settings).where(eq(settings.id, id)).get();
      const created_at = row?.created_at ?? clock.now().getTime();
      local.save('settings', id, { created_at, key, value });
    },
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('settings')) listener();
      }),
  };
}

/** Read only: a profile written before the first pull would replace the one on the server. */
export const createSqliteProfileReader = (local: LocalDatabase): ProfileReader => ({
  locale(): Locale | null {
    const row = local.db.select().from(profile).where(isNull(profile.deleted_at)).get();
    return row?.locale ?? null;
  },
  subscribe: (listener) =>
    local.subscribe((tables) => {
      if (tables.has('profile')) listener();
    }),
});
