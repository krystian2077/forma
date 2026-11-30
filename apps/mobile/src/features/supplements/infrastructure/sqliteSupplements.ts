import { and, asc, eq, gte, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import { LocalDate, type IsoWeekday } from '@/core/domain/LocalDate';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { supplementLogs, supplements } from '@/platform/db/schema/wellbeing';

import type { SupplementRepository } from '../application/SupplementStore';
import { TIMES, type Supplement, type SupplementForm } from '../domain/supplement';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly now: () => number;
}

type Row = typeof supplements.$inferSelect;

const toSupplement = (row: Row): Supplement => ({
  id: row.id,
  since: LocalDate.fromInstant(new Date(row.created_at)).toString(),
  name: row.name,
  abbr: row.abbr,
  color: row.color,
  dose: row.dose_value,
  unit: row.dose_unit,
  // A moment of a newer version is better shown somewhere than nowhere.
  when: TIMES.find((one) => one === row.time_of_day) ?? 'morning',
  time: row.time,
  days: row.days,
  weekdays: row.weekdays as IsoWeekday[],
  hasReminder: row.reminder,
  left: row.servings_left,
  note: row.note ?? '',
});

const toPayload = (form: SupplementForm) => ({
  name: form.name,
  abbr: form.abbr,
  color: form.color,
  dose_value: form.dose,
  dose_unit: form.unit,
  time_of_day: form.when,
  time: form.time,
  days: form.days,
  weekdays: [...form.weekdays],
  reminder: form.hasReminder,
  servings_left: form.left,
  note: form.note || null,
});

export function createSqliteSupplements({ local, ids, now }: Dependencies): SupplementRepository {
  const rows = () =>
    local.db
      .select()
      .from(supplements)
      .where(and(isNull(supplements.deleted_at), eq(supplements.archived, false)))
      .orderBy(asc(supplements.position), asc(supplements.created_at), asc(supplements.id))
      .all();
  const logs = (id: string, date: string) =>
    local.db
      .select()
      .from(supplementLogs)
      .where(
        and(
          eq(supplementLogs.supplement_id, id),
          eq(supplementLogs.date, date),
          isNull(supplementLogs.deleted_at),
        ),
      )
      .all();
  return {
    all: () => rows().map(toSupplement),
    taken: (since) =>
      local.db
        .select()
        .from(supplementLogs)
        .where(
          and(
            gte(supplementLogs.date, since),
            eq(supplementLogs.skipped, false),
            isNull(supplementLogs.deleted_at),
          ),
        )
        .all()
        .map(({ supplement_id, date, taken_at }) => ({
          supplementId: supplement_id,
          date,
          at: taken_at,
        })),
    add(form) {
      local.save('supplements', ids.next(), {
        ...toPayload(form),
        created_at: now(),
        servings_per_pack: form.left,
        position: rows().length,
        archived: false,
      });
    },
    change(id, change) {
      const row = rows().find((one) => one.id === id);
      if (!row) return;
      const { id: _, updated_at: _at, version: _version, deleted_at: _deleted, ...payload } = row;
      const form = { ...toSupplement(row), ...change };
      local.save('supplements', id, { ...payload, ...toPayload(form) });
    },
    remove: (id) => local.remove('supplements', id),
    take(id, date) {
      if (logs(id, date).some(({ skipped }) => !skipped)) return;
      local.save('supplement_logs', ids.next(), {
        created_at: now(),
        supplement_id: id,
        date,
        taken_at: now(),
        skipped: false,
      });
    },
    // Two phones may both have ticked it.
    untake: (id, date) => logs(id, date).forEach((log) => local.remove('supplement_logs', log.id)),
    atomically: (work) => local.transaction(work),
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('supplements') || tables.has('supplement_logs')) listener();
      }),
  };
}
