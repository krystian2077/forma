import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { ProposalStore } from '../application/ProposalStore';
import type { Proposal } from '../domain/rules';

const ProposalContext = createContext<ProposalStore | null>(null);

interface ProposalProviderProps {
  readonly account: { readonly proposals: ProposalStore } | null;
  readonly children: ReactNode;
}

export const ProposalProvider = ({ account, children }: ProposalProviderProps) => (
  <ProposalContext value={account?.proposals ?? null}>{children}</ProposalContext>
);

export function useProposalStore(): ProposalStore {
  const store = useContext(ProposalContext);
  if (!store) throw new Error('Proposals need somebody signed in');
  return store;
}

export function useProposals(): readonly Proposal[] {
  const store = useProposalStore();
  return useSyncExternalStore(store.subscribe, store.open);
}

/** Grams to reach the next time at this place of the plan; null without a goal. */
export function useGoal(itemId: string): number | null {
  const store = useProposalStore();
  return useSyncExternalStore(store.subscribe, () => store.goal(itemId));
}
