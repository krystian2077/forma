import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { DayEditor } from '../application/DayEditor';
import type { PlanStore } from '../application/PlanStore';
import type { ArchivedPlan, Plan, PlanExercises } from '../application/ports';
import type { PlanDay } from '../domain/planDay';
import type { Program } from '../domain/program';

export interface PlanServices {
  readonly store: PlanStore;
  readonly editor: DayEditor;
  readonly exercises: PlanExercises;
}

const PlanContext = createContext<PlanServices | null>(null);

interface PlanProviderProps {
  readonly services: PlanServices | null;
  readonly children: ReactNode;
}

export const PlanProvider = ({ services, children }: PlanProviderProps) => (
  <PlanContext value={services}>{children}</PlanContext>
);

function useServices(): PlanServices {
  const services = useContext(PlanContext);
  if (!services) throw new Error('A plan needs somebody signed in');
  return services;
}

export const usePlanStore = (): PlanStore => useServices().store;
export const useDayEditor = (): DayEditor => useServices().editor;
export const usePlanExercises = (): PlanExercises => useServices().exercises;

export function usePlan(): Plan | null {
  const store = usePlanStore();
  return useSyncExternalStore(store.subscribe, store.plan);
}

export function useArchived(): readonly ArchivedPlan[] {
  const store = usePlanStore();
  return useSyncExternalStore(store.subscribe, store.archived);
}

export function usePrograms(): readonly Program[] {
  const store = usePlanStore();
  return useSyncExternalStore(store.subscribe, store.programs);
}

export function useEditedDay(): PlanDay | null {
  const editor = useDayEditor();
  return useSyncExternalStore(editor.subscribe, editor.view);
}
