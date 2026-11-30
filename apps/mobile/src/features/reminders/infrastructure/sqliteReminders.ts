import { and, asc, eq, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import type { IsoWeekday } from '@/core/domain/LocalDate';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { reminders } from '@/platform/db/schema/wellbeing';

import type { ReminderRepository } from '../application/ReminderStore';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly now: () => number;
}

/** Those made here; the ones of supplements belong to their module. */
export function createSqliteReminders({ local, ids, now }: Dependencies): ReminderRepository {
  const isOwn = and(isNull(reminders.deleted_at), eq(reminders.kind, 'custom'));
  return {
    all: () =>
      local.db
        .select()
        .from(reminders)
        .where(isOwn)
        .orderBy(asc(reminders.created_at), asc(reminders.id))
        .all()
        .map(({ id, title, time, weekdays, enabled }) => ({
          id,
          title,
          time,
          weekdays: weekdays as IsoWeekday[],
          isEnabled: enabled,
        })),
    add({ title, time, weekdays }) {
      local.save('reminders', ids.next(), {
        created_at: now(),
        title,
        time,
        weekdays: [...weekdays],
        enabled: true,
        kind: 'custom',
      });
    },
    setEnabled(id, enabled) {
      const row = local.db
        .select()
        .from(reminders)
        .where(and(eq(reminders.id, id), isOwn))
        .get();
      if (!row) return;
      const { id: _id, updated_at: _at, version: _version, deleted_at: _deleted, ...payload } = row;
      local.save('reminders', id, { ...payload, enabled });
    },
    remove: (id) => local.remove('reminders', id),
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('reminders')) listener();
      }),
  };
}
