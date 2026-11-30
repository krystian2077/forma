import { useRouter } from 'expo-router';
import { useState } from 'react';

import { SummaryScreen, useHistory } from '@/features/history';
import { useWorkout, WorkoutScreen } from '@/features/workout';

/**
 * The workout, and after it its summary in the same place: a modal that closed and another one that
 * opened would show the main screen in between.
 */
export function WorkoutRoute() {
  const router = useRouter();
  const { repository } = useHistory();
  const running = useWorkout((view) => view?.id ?? null);
  const [last, setLast] = useState(running);
  if (running !== null && running !== last) setLast(running);
  const isFinished = last !== null && repository.workout(last) !== null;
  return isFinished ? (
    <SummaryScreen
      id={last}
      onDone={() => router.dismissTo('/')}
      onKeep={() => {
        router.dismissTo('/');
        router.push({ pathname: '/plan/day/[id]', params: { id: 'new', session: last } });
      }}
    />
  ) : (
    <WorkoutScreen />
  );
}
