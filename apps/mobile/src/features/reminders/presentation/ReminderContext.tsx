import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { ReminderStore } from '../application/ReminderStore';
import type { Reminder } from '../domain/schedule';

const ReminderContext = createContext<ReminderStore | null>(null);

interface ReminderProviderProps {
  readonly account: { readonly reminders: ReminderStore } | null;
  readonly children: ReactNode;
}

export const ReminderProvider = ({ account, children }: ReminderProviderProps) => (
  <ReminderContext value={account?.reminders ?? null}>{children}</ReminderContext>
);

export function useReminderStore(): ReminderStore {
  const store = useContext(ReminderContext);
  if (!store) throw new Error('Reminders need somebody signed in');
  return store;
}

export function useReminders(): readonly Reminder[] {
  const store = useReminderStore();
  return useSyncExternalStore(store.subscribe, store.all);
}
