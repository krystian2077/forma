import type { TableName } from '@forma/api';

import { award, createSqliteHistory, RecordKeeper, type HistoryStore } from '@/features/history';
import { describeExercise, overviewOf, type WorkoutRepository } from '@/features/workout';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly userId: string;
  readonly workouts: WorkoutRepository;
  readonly isWorkingOut: () => boolean;
  readonly breathe: () => Promise<void>;
  readonly onCrash: (error: unknown) => void;
}

const SOURCES: readonly TableName[] = ['sessions', 'session_exercises', 'sets'];

/** Joins the history with the workout: neither feature knows the other one. */
export function createHistory(deps: Dependencies) {
  const { local, userId, workouts, onCrash } = deps;
  const repository = createSqliteHistory({
    local,
    userId,
    nameOf: (id) => describeExercise(local.db, id).name,
  });
  const records = new RecordKeeper(repository, deps.breathe);
  const refresh = () => void records.refresh().catch(onCrash);

  const isWeekFull: Parameters<typeof award>[0]['isWeekFull'] = (sessions) => {
    const today = sessions[0]?.date;
    if (!today) return false;
    const { week, doneCount } = overviewOf({ today, days: workouts.plannedDays(), sessions });
    return week.length > 0 && doneCount === week.length;
  };

  /** The workout is already safe, so a failure here must not look like losing it. */
  const settle = (id: string) => {
    try {
      records.refreshNow(repository.exercisesOf(id).map(({ exerciseId }) => exerciseId));
      award({ repository, isWeekFull }, id);
    } catch (error) {
      onCrash(error);
    }
  };

  // While sets are being saved nothing here changes; the end of the workout catches up.
  local.subscribe((tables) => {
    if (SOURCES.some((table) => tables.has(table)) && !deps.isWorkingOut()) refresh();
  });

  const store: HistoryStore = { repository, records };
  return {
    store,
    /** Right after the end of a workout. */
    onFinished(id: string) {
      settle(id);
      refresh();
    },
    /** Catches up with whatever a killed app left undone. */
    start() {
      const last = repository.workouts()[0];
      if (last) settle(last.id);
      refresh();
    },
    stop: () => records.stop(),
  };
}
