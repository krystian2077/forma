import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { CorrectionStore } from '../application/CorrectionStore';
import type { Correction } from '../domain/correction';

const CorrectionContext = createContext<CorrectionStore | null>(null);

interface CorrectionProviderProps {
  readonly store: CorrectionStore | null;
  readonly children: ReactNode;
}

export const CorrectionProvider = ({ store, children }: CorrectionProviderProps) => (
  <CorrectionContext value={store}>{children}</CorrectionContext>
);

export function useCorrectionStore(): CorrectionStore {
  const store = useContext(CorrectionContext);
  if (!store) throw new Error('A correction needs somebody signed in');
  return store;
}

export function useCorrection(): Correction | null {
  const store = useCorrectionStore();
  return useSyncExternalStore(store.subscribe, store.view);
}
