import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import { useToday } from '@/composition/useToday';
import type { ReminderStore } from '@/features/reminders';

import type { Cabinet, SupplementStore } from '../application/SupplementStore';
import type { Day } from '../domain/supplement';

interface Account {
  readonly supplements: SupplementStore;
  readonly reminders: ReminderStore;
}

const SupplementContext = createContext<Account | null>(null);

interface SupplementProviderProps {
  readonly account: Account | null;
  readonly children: ReactNode;
}

export const SupplementProvider = ({ account, children }: SupplementProviderProps) => (
  <SupplementContext value={account}>{children}</SupplementContext>
);

function useAccount(): Account {
  const account = useContext(SupplementContext);
  if (!account) throw new Error('Supplements need somebody signed in');
  return account;
}

export const useSupplementStore = (): SupplementStore => useAccount().supplements;

/** Asks the system for a permission, the first time there is something to ring for. */
export function useAskForReminders(): () => void {
  const { reminders } = useAccount();
  return () => void reminders.request();
}

export function useCabinet(): Cabinet & { readonly day: Day } {
  const { supplements: store } = useAccount();
  const cabinet = useSyncExternalStore(store.subscribe, store.view);
  const date = useToday();
  return { ...cabinet, day: { date, training: cabinet.training, taken: cabinet.taken } };
}
