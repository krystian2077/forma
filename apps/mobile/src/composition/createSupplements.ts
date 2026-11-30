import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import { LocalDate } from '@/core/domain/LocalDate';
import type { PlanStore } from '@/features/plan';
import type { Reminder } from '@/features/reminders';
import { createSqliteSupplements, reminderDays, SupplementStore } from '@/features/supplements';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly plan: PlanStore;
}

/** A row of days is never longer than this. */
const READ_DAYS = 400;

/** Joins supplements with the plan, whose days are training days. */
export function createSupplements({ local, ids, clock, plan }: Dependencies): SupplementStore {
  const store = new SupplementStore({
    repository: createSqliteSupplements({ local, ids, now: () => clock.now().getTime() }),
    since: () => LocalDate.fromInstant(clock.now()).plusDays(-READ_DAYS).toString(),
    training: () => (plan.plan()?.days ?? []).flatMap(({ weekdays }) => weekdays),
  });
  plan.subscribe(store.refresh);
  return store;
}

/** What rings because somebody wanted to be reminded of a supplement. */
export function remindersOf(store: SupplementStore): readonly Reminder[] {
  const { supplements, training } = store.view();
  return supplements.flatMap((one) =>
    one.hasReminder && one.time
      ? [
          {
            id: one.id,
            title: one.name,
            time: one.time,
            weekdays: reminderDays(one, training),
            isEnabled: true,
          },
        ]
      : [],
  );
}
