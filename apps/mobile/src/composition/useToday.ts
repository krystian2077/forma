import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { LocalDate } from '@/core/domain/LocalDate';

import { useContainer } from './ContainerProvider';

const SECOND = 1000;

function untilMidnight(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return midnight.getTime() - now.getTime() + SECOND;
}

/** Today in the device calendar: anew at midnight, and when the app returns to the foreground. */
export function useToday(): LocalDate {
  const { clock } = useContainer();
  const [today, setToday] = useState(() => LocalDate.fromInstant(clock.now()));
  useEffect(() => {
    const look = () => {
      const current = LocalDate.fromInstant(clock.now());
      setToday((previous) => (previous.equals(current) ? previous : current));
    };
    const timer = setTimeout(look, untilMidnight(clock.now()));
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') look();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [clock, today]);
  return today;
}
