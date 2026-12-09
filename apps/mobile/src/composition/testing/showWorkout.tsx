import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import {
  createMemorySettingsRepository,
  SettingsProvider,
  SettingsStore,
  type SettingKey,
} from '@/features/settings';
import { createExerciseNotes, LibraryProvider, type Exercise } from '@/features/library';
import { CardsProvider, createSqliteLayouts, LayoutStore } from '@/features/cards';
import { HistoryProvider } from '@/features/history';
import { PlanProvider } from '@/features/plan';
import { createSqliteRecipes, RecipeProvider } from '@/features/recipes';
import { SupplementProvider } from '@/features/supplements';
import { ProposalProvider } from '@/features/proposals';
import { createSqliteReminders, ReminderProvider, ReminderStore } from '@/features/reminders';
import { AccountProvider } from '@/features/account';
import { PersonProvider } from '@/features/profile';
import { createTestPerson } from '@/features/profile/testing/fakePhotos';
import { createTestVoice } from '@/features/voice/testing/fakeSpeech';
import {
  CorrectionProvider,
  CorrectionStore,
  createAgenda,
  createSqliteCorrection,
  WorkoutProvider,
} from '@/features/workout';
import type { setUp } from '@/features/workout/testing/setUpWorkout';
import { START } from '@/features/workout/testing/setUpWorkout';
import { Modules } from '@/modules/contract/Modules';
import { MANIFESTS, RELEASED_STAGES } from '@/modules/registry';
import '@/platform/i18n/i18n';
import { HapticsProvider } from '@/ui';

import { createHistory } from '../createHistory';
import { Appearance } from '../Appearance';
import { createPlan } from '../createPlan';
import { createProposals } from '../createProposals';
import { lighterWeekNow } from '../modeNow';
import { createSupplements, remindersOf } from '../createSupplements';
import type { AccountScope } from '../AccountScope';
import { AccountScopeProvider } from '../AccountScopeContext';
import type { ActiveAccount } from '../ActiveAccount';
import { CARDS } from '../cards/catalog';
import { ContainerProvider } from '../ContainerProvider';
import { ModulesProvider } from '../modules';
import { container } from './testContainer';
import { createFakeNotifier } from './fakeNotifier';
import { sharingOf } from './sharingOf';

export { container };
const silent = () => undefined;

export const exerciseId = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b22';

type World = ReturnType<typeof setUp>;

const other = {
  id: 'squat',
  key: 'squat',
  shortName: 'Przysiad',
  setType: 'weight_reps',
  isUnilateral: false,
  isOwn: false,
  namePl: 'Przysiad ze sztangą',
  name: 'Przysiad ze sztangą',
  nameEn: 'Squat',
  aliases: [],
  popularity: 1,
  technique: { start: 'Stań.', steps: ['Zejdź.', 'Wstań.'], mistakes: [] },
  equipment: 'cable',
  primaryMuscles: ['quads'],
  secondaryMuscles: [],
} as unknown as Exercise;

/** What the library knows; anything else is unknown to it. */
const MACHINES = { pulldown: 'cable', bench: 'barbell', [exerciseId]: 'machine' };

const known = new Map<string, Exercise>();
const machine = (id: string): Exercise => {
  const equipment = MACHINES[id as keyof typeof MACHINES];
  const found = known.get(id) ?? ({ ...other, id, equipment } as unknown as Exercise);
  known.set(id, found);
  return found;
};

const exercises: readonly Exercise[] = [other];

const USER = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';

function libraryOf({ local }: World) {
  const all = () => exercises;
  return {
    exercises: {
      all,
      find: (id: string) => (id in MACHINES ? machine(id) : id === other.id ? other : null),
      substitutesOf: all,
      subscribe: () => silent,
    },
    notes: createExerciseNotes({ local, userId: USER, clock: container.clock }),
  };
}

/** What the screens of the account touch: who is signed in, and how the copy is doing. */
export function createFakeAccount(local?: unknown) {
  let status: { isRunning: boolean; last: string | null } = { isRunning: false, last: 'Done' };
  const listeners = new Set<() => void>();
  const setStatus = (next: typeof status) => {
    status = next;
    listeners.forEach((listener) => listener());
  };
  const sync = {
    current: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    request: jest.fn(),
  };
  const remover = { remove: jest.fn() };
  return {
    scope: { local, sync, remover, ownExercises: { add: jest.fn(() => 'own'), remove: jest.fn() } },
    active: {
      signOut: jest.fn(async () => undefined),
      eraseAndSignOut: jest.fn(async () => undefined),
    },
    enter: jest.fn(async () => null),
    setStatus,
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
  const history = createHistory({
    local: world.local,
    userId: USER,
    workouts: world.repository,
    isWorkingOut: () => world.store.view() !== null,
    breathe: () => Promise.resolve(),
    onCrash: (error) => {
      throw error;
    },
  });
  world.setOnFinished(history.onFinished);
  let added = 0;
  const ids = { next: () => `corrected-${(added += 1)}` };
  const correction = new CorrectionStore({
    repository: createSqliteCorrection(world.local, ids),
    ids,
    onCorrected: history.onCorrected,
  });
  const library = libraryOf(world);
  const plan = createPlan({
    local: world.local,
    catalog: library.exercises,
    ids: { next: () => `planned-${(added += 1)}` },
    clock: container.clock,
  });
  const proposals = createProposals({
    local: world.local,
    ids: { next: () => `proposal-${(added += 1)}` },
    clock: container.clock,
    plan: plan.store,
    history: history.store.repository,
    isReturning: () => false,
    catalog: library.exercises,
  });
  history.store.changes.subscribe(proposals.refresh);
  const lighterWeek = lighterWeekNow({ proposals, settings, isReturning: () => false });
  world.setLighterWeek(lighterWeek.isNow);
  const { person, bodyWeight, bodyPhotos, photoPicker } = createTestPerson(world.local, {
    userId: USER,
    now: START,
  });
  const layouts = new LayoutStore(
    createSqliteLayouts({ local: world.local, userId: USER, now: () => START }),
  );
  const account = createFakeAccount(world.local);
  const shared = sharingOf(plan, library.exercises);
  const spoken = createTestVoice();
  const notifier = createFakeNotifier();
  const recipes = createSqliteRecipes({
    local: world.local,
    ids: { next: () => `recipe-${(added += 1)}` },
    now: () => START,
  });
  const supplements = createSupplements({
    local: world.local,
    ids: { next: () => `supplement-${(added += 1)}` },
    clock: container.clock,
    plan: plan.store,
  });
  const reminders = new ReminderStore({
    others: () => remindersOf(supplements),
    repository: createSqliteReminders({
      local: world.local,
      ids: { next: () => `reminder-${(added += 1)}` },
      now: () => START,
    }),
    notifier,
    onCrash: silent,
  });
  supplements.subscribe(reminders.refresh);
  const view = await render(
    <ContainerProvider container={container}>
      <SettingsProvider store={settings}>
        <ModulesProvider modules={modules}>
          <HapticsProvider haptics={container.haptics}>
            <LibraryProvider library={library}>
              <HistoryProvider history={history.store}>
                <WorkoutProvider services={{ workout: world.store, agenda, lighterWeek }}>
                  <CorrectionProvider store={correction}>
                    <PlanProvider services={plan}>
                      <ReminderProvider account={{ reminders }}>
                        <ProposalProvider account={{ proposals }}>
                          <SupplementProvider account={{ supplements, reminders }}>
                            <RecipeProvider account={{ recipes }}>
                              <PersonProvider person={{ person, bodyWeight, bodyPhotos }}>
                                <AccountProvider enter={account.enter}>
                                  <AccountScopeProvider
                                    active={account.active as unknown as ActiveAccount}
                                    scope={account.scope as unknown as AccountScope}
                                  >
                                    <CardsProvider account={{ layouts }} catalog={CARDS}>
                                      <Appearance>{spoken.wrap(shared.wrap(page))}</Appearance>
                                    </CardsProvider>
                                  </AccountScopeProvider>
                                </AccountProvider>
                              </PersonProvider>
                            </RecipeProvider>
                          </SupplementProvider>
                        </ProposalProvider>
                      </ReminderProvider>
                    </PlanProvider>
                  </CorrectionProvider>
                </WorkoutProvider>
              </HistoryProvider>
            </LibraryProvider>
          </HapticsProvider>
        </ModulesProvider>
      </SettingsProvider>
    </ContainerProvider>,
  );
  const turn = (id: 'quickRepeat' | 'records' | 'restTimer' | 'workoutNote', isOn: boolean) =>
    act(async () => modules.setOn(id, isOn));
  const setting = (key: SettingKey) => settings.get(key);
  return {
    ...view,
    turn,
    setting,
    correction,
    history,
    plan,
    person,
    bodyWeight,
    bodyPhotos,
    photoPicker,
    speech: spoken.speech,
    account,
    modules,
    reminders,
    notifier,
    layouts,
    proposals,
    supplements,
    recipes,
    ...shared,
  };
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
