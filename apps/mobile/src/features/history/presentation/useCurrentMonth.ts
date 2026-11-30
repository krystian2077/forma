import { useMemo } from 'react';

import { useModule } from '@/composition/modules';
import { useToday } from '@/composition/useToday';

import { monthOf, type Month } from '../domain/calendar';

/** For modules, which know the app only through features. */
export function useCurrentMonth(): Month {
  const today = useToday();
  return useMemo(() => monthOf(today), [today]);
}

export const useHasRecords = (): boolean => useModule('records').isEnabled;
