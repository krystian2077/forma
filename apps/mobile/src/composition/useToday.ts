import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { LocalDate } from '@/core/domain/LocalDate';

import { useContainer } from './ContainerProvider';

/** Today in the device calendar, refreshed whenever the app returns to the foreground. */
export function useToday(): LocalDate {
  const { clock } = useContainer();
  const [today, setToday] = useState(() => LocalDate.fromInstant(clock.now()));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const current = LocalDate.fromInstant(clock.now());
      setToday((previous) => (previous.equals(current) ? previous : current));
    });
    return () => subscription.remove();
  }, [clock]);
  return today;
}
