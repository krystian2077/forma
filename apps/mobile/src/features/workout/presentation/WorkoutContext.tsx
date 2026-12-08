import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import { useSetting } from '@/features/settings';
import { useToday } from '@/composition/useToday';

import type { WorkoutStore } from '../application/WorkoutStore';
import type { WorkoutView } from '../application/workoutView';
import { choiceFor, recoveryOf, type Recovery } from '../domain/recovery';
import { parseShift } from '../domain/shift';
import { overviewOf, type Overview } from '../domain/overview';
import type { Agenda } from '../application/Agenda';
import type { LighterWeekMode } from '../application/workoutContract';

interface WorkoutServices {
  readonly workout: WorkoutStore;
  readonly agenda: Agenda;
  /** Missing where nothing can accept a lighter week. */
  readonly lighterWeek?: LighterWeekMode;
}

const WorkoutContext = createContext<WorkoutServices | null>(null);

interface WorkoutProviderProps {
  readonly services: WorkoutServices | null;
  readonly children: ReactNode;
}

export const WorkoutProvider = ({ services, children }: WorkoutProviderProps) => (
  <WorkoutContext value={services}>{children}</WorkoutContext>
);

function useServices(): WorkoutServices {
  const services = useContext(WorkoutContext);
  if (!services) throw new Error('A workout needs somebody signed in');
  return services;
}

export const useWorkoutStore = (): WorkoutStore => useServices().workout;

/**
 * One part of the running workout. The selector has to return a primitive or an object that stays
 * the same until it changes: then a digit draws one cell again and not the whole screen.
 */
export function useWorkout<Part>(select: (view: WorkoutView | null) => Part): Part {
  const store = useWorkoutStore();
  return useSyncExternalStore(store.subscribe, () => select(store.view()));
}

export const useAgenda = (): Agenda => useServices().agenda;

const NEVER: LighterWeekMode = {
  isNow: () => false,
  subscribe: () => () => undefined,
  end: () => undefined,
};

/** Half of the sets this week, and how to have them all back. */
export function useLighterWeek(): { readonly isNow: boolean; readonly end: () => void } {
  const mode = useServices().lighterWeek ?? NEVER;
  const isNow = useSyncExternalStore(mode.subscribe, mode.isNow);
  return { isNow, end: mode.end };
}

export function useOverview(): Overview {
  const { agenda } = useServices();
  const { days, sessions } = useSyncExternalStore(agenda.subscribe, agenda.get);
  const today = useToday();
  const [isOn] = useSetting('hints.missedDay');
  const [shiftNote] = useSetting('hints.shift');
  const shift = parseShift(shiftNote, today);
  const overview = overviewOf({ today, days, sessions, shift });
  return isOn ? overview : { ...overview, missed: null };
}

/** Coming back after a break; null when there was none, or nobody wants to hear about it. */
export function useRecovery(): Recovery | null {
  const { agenda } = useServices();
  const { sessions } = useSyncExternalStore(agenda.subscribe, agenda.get);
  const today = useToday();
  const [isOn] = useSetting('hints.returnAfterBreak');
  const [chosen] = useSetting('hints.recovery');
  return isOn ? recoveryOf({ today, sessions, chosen }) : null;
}

export function useChooseRecovery(): (percent: number) => void {
  const recovery = useRecovery();
  const [, choose] = useSetting('hints.recovery');
  return (percent) => {
    if (recovery) choose(choiceFor(recovery, percent));
  };
}
