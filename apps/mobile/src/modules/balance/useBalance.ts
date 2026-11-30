import { useMemo } from 'react';

import { useHistory, useHistoryVersion } from '@/features/history';
import { useExerciseSearch, type Effort } from '@/features/library';
import { usePlanLoad } from '@/features/plan';

import { doneLoad } from './doneLoad';

export type Source = 'plan' | 'done';

export function useDone(): readonly Effort[] {
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const exercises = useExerciseSearch().find('');
  return useMemo(() => {
    const known = new Map(exercises.map((one) => [String(one.id), one]));
    return version >= 0 ? doneLoad(repository, known) : [];
  }, [repository, version, exercises]);
}

export function useBalance(source: Source): readonly Effort[] {
  const [planned, done] = [usePlanLoad(), useDone()];
  return source === 'plan' ? planned : done;
}
