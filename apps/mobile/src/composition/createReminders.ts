import type { IdGenerator } from '@/core/application/IdGenerator';
import { createSqliteReminders, ReminderStore, type Notifier } from '@/features/reminders';
import type { SettingsStore } from '@/features/settings';
import type { SupplementStore } from '@/features/supplements';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

import { remindersOf } from './createSupplements';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly settings: SettingsStore;
  readonly supplements: SupplementStore;
  readonly ids: IdGenerator;
  readonly now: () => number;
  readonly notifier: Notifier;
  readonly onCrash: (error: unknown) => void;
}

/** The person's reminders, and those of the supplements while their module is on. */
export function createReminders({ local, settings, supplements, ids, now, ...deps }: Dependencies) {
  const hasSupplements = () => settings.getFlag('modules.supplements') ?? false;
  const reminders = new ReminderStore({
    others: () => (hasSupplements() ? remindersOf(supplements) : []),
    repository: createSqliteReminders({ local, ids, now }),
    notifier: deps.notifier,
    onCrash: deps.onCrash,
  });
  supplements.subscribe(reminders.refresh);
  let wereOn = hasSupplements();
  settings.subscribe(() => {
    if (hasSupplements() === wereOn) return;
    wereOn = !wereOn;
    reminders.refresh();
  });
  return reminders;
}
