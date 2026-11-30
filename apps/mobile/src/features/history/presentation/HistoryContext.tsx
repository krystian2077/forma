import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';

import type { HistoryStore } from '../application/HistoryStore';
import { summaryOf, type Summary } from '../application/summary';

const HistoryContext = createContext<HistoryStore | null>(null);
const SummaryContext = createContext<Summary | null>(null);

interface HistoryProviderProps {
  readonly history: HistoryStore | null;
  readonly children: ReactNode;
}

export const HistoryProvider = ({ history, children }: HistoryProviderProps) => (
  <HistoryContext value={history}>{children}</HistoryContext>
);

export function useHistory(): HistoryStore {
  const history = useContext(HistoryContext);
  if (!history) throw new Error('A history needs somebody signed in');
  return history;
}

/** Another number after every change of the past: a correction, or another phone. */
export function useHistoryVersion(): number {
  const { changes } = useHistory();
  return useSyncExternalStore(changes.subscribe, changes.version);
}

interface SummaryProviderProps {
  readonly id: string;
  readonly children: (summary: Summary | null) => ReactNode;
}

/** Counted once: a finished workout does not change while one looks at it. */
export function SummaryProvider({ id, children }: SummaryProviderProps) {
  const { repository } = useHistory();
  const [summary] = useState(() => summaryOf(repository, id));
  return <SummaryContext value={summary}>{children(summary)}</SummaryContext>;
}

/** What the sections of modules read. */
export function useSummary(): Summary {
  const summary = useContext(SummaryContext);
  if (!summary) throw new Error('useSummary needs a SummaryProvider above');
  return summary;
}
