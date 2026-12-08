import { createContext, useContext, type ReactNode } from 'react';

import type { PlanSharing } from '../application/PlanSharing';

const PlanSharingContext = createContext<PlanSharing | null>(null);

interface PlanSharingProviderProps {
  /** The signed-in account, null before sign-in. */
  readonly account: { readonly sharing: PlanSharing } | null;
  readonly children: ReactNode;
}

export const PlanSharingProvider = ({ account, children }: PlanSharingProviderProps) => (
  <PlanSharingContext value={account?.sharing ?? null}>{children}</PlanSharingContext>
);

export function usePlanSharing(): PlanSharing {
  const sharing = useContext(PlanSharingContext);
  if (!sharing) throw new Error('Sharing a plan needs somebody signed in');
  return sharing;
}
