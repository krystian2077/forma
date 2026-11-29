import type { FinishedSession, PlannedDay } from '../domain/overview';

export interface AgendaData {
  readonly days: readonly PlannedDay[];
  readonly sessions: readonly FinishedSession[];
}

export interface Agenda {
  get(): AgendaData;
  subscribe(listener: () => void): () => void;
}
