import type { TableName } from '@forma/api';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';

import type { Agenda, AgendaData } from '../application/Agenda';
import type { WorkoutRepository } from '../application/workout';

interface AgendaDependencies {
  readonly local: LocalDatabase;
  readonly repository: Pick<WorkoutRepository, 'plannedDays' | 'finishedSessions'>;
  readonly onContent: (listener: () => void) => void;
}

const PLAN_TABLES: readonly TableName[] = ['plans', 'plan_days', 'plan_items', 'exercises'];

/** What the main screen is made of, read again only when it changed. */
export function createAgenda({ local, repository, onContent }: AgendaDependencies): Agenda {
  const listeners = new Set<() => void>();
  let data: AgendaData | null = null;
  const read = (): AgendaData => {
    data ??= { days: repository.plannedDays(), sessions: repository.finishedSessions() };
    return data;
  };
  const announce = () => listeners.forEach((listener) => listener());

  local.subscribe((tables) => {
    const hasPlan = PLAN_TABLES.some((table) => tables.has(table));
    if (!hasPlan && !tables.has('sessions')) return;
    data = {
      days: hasPlan ? repository.plannedDays() : read().days,
      sessions: repository.finishedSessions(),
    };
    announce();
  });
  onContent(() => {
    data = null;
    announce();
  });

  return {
    get: read,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
