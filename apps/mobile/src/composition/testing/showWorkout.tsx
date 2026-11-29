import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  createMemorySettingsRepository,
  SettingsProvider,
  SettingsStore,
} from '@/features/settings';
import { createExerciseNotes, LibraryProvider, type Exercise } from '@/features/library';
import { createAgenda, WorkoutProvider } from '@/features/workout';
import type { setUp } from '@/features/workout/testing/setUpWorkout';
import { START } from '@/features/workout/testing/setUpWorkout';
import { Modules } from '@/modules/contract/Modules';
import { MANIFESTS, RELEASED_STAGES } from '@/modules/registry';
import '@/platform/i18n/i18n';

import { HapticsProvider } from '@/ui';

import type { Container } from '../container';
import { ContainerProvider } from '../ContainerProvider';
import { ModulesProvider } from '../modules';

const silent = () => undefined;
export const container: Container = {
  clock: { now: () => new Date(START) },
  errors: { report: silent },
  haptics: {
    press: silent,
    selection: silent,
    setSaved: silent,
    record: silent,
    restEnd: silent,
    workoutEnd: silent,
    error: silent,
  },
};

export const exerciseId = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b22';

type World = ReturnType<typeof setUp>;

const other = {
  id: 'squat',
  shortName: 'Przysiad',
  equipment: 'cable',
  primaryMuscles: ['quads'],
  secondaryMuscles: [],
} as unknown as Exercise;

const exercises: readonly Exercise[] = [other];

function libraryOf({ local }: World) {
  const all = () => exercises;
  return {
    exercises: { all, find: () => null, substitutesOf: all, subscribe: () => silent },
    notes: createExerciseNotes({
      local,
      userId: '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21',
      clock: container.clock,
    }),
  };
}

export async function show(world: World, page: ReactNode, saved: Record<string, unknown> = {}) {
  const settings = new SettingsStore(createMemorySettingsRepository(saved));
  const modules = new Modules({
    manifests: MANIFESTS,
    released: RELEASED_STAGES,
    flags: settings,
  });
  const agenda = createAgenda({
    local: world.local,
    repository: world.repository,
    onContent: silent,
  });
  const view = await render(
    <ContainerProvider container={container}>
      <SettingsProvider store={settings}>
        <ModulesProvider modules={modules}>
          <HapticsProvider haptics={container.haptics}>
            <LibraryProvider library={libraryOf(world)}>
              <WorkoutProvider services={{ workout: world.store, agenda }}>{page}</WorkoutProvider>
            </LibraryProvider>
          </HapticsProvider>
        </ModulesProvider>
      </SettingsProvider>
    </ContainerProvider>,
  );
  const turn = (id: 'quickRepeat', isOn: boolean) => act(async () => modules.setOn(id, isOn));
  return { ...view, turn };
}

export const resting = { 'modules.restTimer': true };

// The time is spoken by the ring, so a screen reader does not meet these.
export const hidden = { includeHiddenElements: true };

export const key = (label: string) => fireEvent(screen.getByLabelText(label), 'pressIn');
export const tap = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
export const typeKeys = async (text: string) => {
  for (const digit of text) await key(digit);
};
export const saveSet = async (kg: string, reps: string) => {
  await typeKeys(kg);
  await tap('Dalej: powtórzenia');
  await typeKeys(reps);
  await tap('Zapisz serię');
};
export const field = (label: string) =>
  screen.getByLabelText(label).props['accessibilityValue'].text;
