import { createApi, type ApiClient } from '@forma/api';

import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import {
  createApiAccountRemover,
  createAuthorizedFetch,
  type AccountRemover,
  type AuthSession,
} from '@/features/account';
import {
  appBundle,
  ContentUpdater,
  createApiContentGateway,
  createExerciseNotes,
  createOwnExercises,
  createSqliteLibrary,
  type ExerciseCatalog,
  type ExerciseNotes,
  type OwnExercises,
} from '@/features/library';
import {
  createSqliteProfileReader,
  createSqliteSettingsRepository,
  SettingsStore,
  type ProfileReader,
} from '@/features/settings';
import { createApiSyncGateway, createSqliteSyncStore, Synchronizer } from '@/features/sync';
import {
  createSqliteSessionRepository,
  createTotalsAfterPull,
  createAgenda,
  createSqliteWorkoutRepository,
  CorrectionStore,
  createSqliteCorrection,
  lighterFor,
  WorkoutStore,
  type Agenda,
  type SessionRepository,
  type WorkoutRepository,
} from '@/features/workout';
import { createSqliteLayouts, LayoutStore } from '@/features/cards';
import type { HistoryStore } from '@/features/history';
import type { PlanServices } from '@/features/plan';
import type { ProposalStore } from '@/features/proposals';
import {
  createSqliteBodyWeight,
  createSqliteProfile,
  ProfileStore,
  type Alarms,
  type BodyWeight,
} from '@/features/profile';
import { createSqliteRecipes, type RecipeRepository } from '@/features/recipes';
import type { SupplementStore } from '@/features/supplements';
import { createSqliteReminders, ReminderStore, type Notifier } from '@/features/reminders';
import { LocalDatabase } from '@/platform/db/LocalDatabase';
import type { OpenDatabase } from '@/platform/db/DatabaseHandle';

import { Arrival } from './Arrival';
import { createWeighIn } from './createWeighIn';
import { followWorkouts } from './followWorkouts';
import { recoveryNow } from './recoveryNow';
import { createHistory } from './createHistory';
import { createPlan } from './createPlan';
import { createProposals } from './createProposals';
import { createSupplements, remindersOf } from './createSupplements';

export interface ScopeDependencies {
  readonly session: AuthSession;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly baseUrl: string;
  readonly open: (userId: string) => OpenDatabase;
  readonly send: (request: Request) => Promise<Response>;
  readonly timers: {
    after(milliseconds: number, work: () => void): () => void;
    breathe(): Promise<void>;
  };
  readonly watch: (onOpportunity: () => void) => () => void;
  /** The copy of the content in the app; tests bring their own. */
  readonly bundle?: typeof appBundle;
  readonly notifier: Notifier & Alarms;
  readonly onCrash: (error: unknown) => void;
}

/** Everything that belongs to the person signed in. Another person gets another scope. */
export interface AccountScope {
  readonly userId: string;
  readonly local: LocalDatabase;
  readonly settings: SettingsStore;
  readonly profile: ProfileReader;
  readonly sessions: SessionRepository;
  readonly exercises: ExerciseCatalog;
  readonly notes: ExerciseNotes;
  readonly agenda: Agenda;
  readonly workouts: WorkoutRepository;
  readonly workout: WorkoutStore;
  readonly history: HistoryStore;
  readonly correction: CorrectionStore;
  readonly plan: PlanServices;
  readonly ownExercises: OwnExercises;
  readonly person: ProfileStore;
  readonly bodyWeight: BodyWeight;
  readonly remover: AccountRemover;
  readonly arrival: Arrival;
  readonly reminders: ReminderStore;
  readonly layouts: LayoutStore;
  readonly proposals: ProposalStore;
  readonly supplements: SupplementStore;
  readonly recipes: RecipeRepository;
  readonly sync: Synchronizer;
  /** Begins talking to the server; called after the first frame. */
  start(): void;
  close(): void;
  /** Closes and removes the data of this account from the phone. */
  erase(): void;
}

function createScopeApi(userId: string, { session, baseUrl, send }: ScopeDependencies) {
  return createApi({
    baseUrl,
    accessToken: () => session.accessToken(userId),
    fetch: createAuthorizedFetch(session, userId, send),
  });
}

function createSynchronizer(local: LocalDatabase, api: ApiClient, deps: ScopeDependencies) {
  const { timers, onCrash } = deps;
  return new Synchronizer({
    store: createSqliteSyncStore(local, { onApplied: createTotalsAfterPull(local) }),
    gateway: createApiSyncGateway(api),
    timers,
    random: Math.random,
    onCrash,
  });
}

export function openAccountScope(userId: string, deps: ScopeDependencies): AccountScope {
  const { clock, open, watch } = deps;
  const database = open(userId);
  const local = new LocalDatabase(database.db, clock);
  const settings = new SettingsStore(createSqliteSettingsRepository({ local, userId, clock }));
  const api = createScopeApi(userId, deps);
  const sync = createSynchronizer(local, api, deps);
  const library = createSqliteLibrary(local);
  const content = new ContentUpdater({
    store: library.store,
    gateway: createApiContentGateway(api),
    bundle: deps.bundle ?? appBundle,
    breathe: () => deps.timers.breathe(),
    now: () => clock.now().getTime(),
  });
  const updateContent = () => void content.run().catch(deps.onCrash);
  const workouts = createSqliteWorkoutRepository(local);
  const now = () => clock.now().getTime();
  const bodyWeight = createSqliteBodyWeight({ local, ids: deps.ids, now });
  const history = createHistory({
    local,
    userId,
    bodyWeights: () => bodyWeight.all(),
    workouts,
    isWorkingOut: () => workout.view() !== null,
    breathe: () => deps.timers.breathe(),
    onCrash: deps.onCrash,
  });
  const recovery = recoveryNow({ settings, clock, workouts });
  const workout: WorkoutStore = new WorkoutStore({
    repository: workouts,
    clock,
    ids: deps.ids,
    defer: (work) => void deps.timers.after(0, work),
    onFinished: (id) => history.onFinished(id),
    lighterBy: (lastDay) => {
      const now = recovery();
      return now ? lighterFor(now, lastDay) : 0;
    },
    hasSupersets: () => settings.getFlag('modules.supersets') ?? false,
    restSetting: () => settings.get('training.restDefault'),
  });
  const correction = new CorrectionStore({
    repository: createSqliteCorrection(local, deps.ids),
    ids: deps.ids,
    onCorrected: (ids) => history.onCorrected(ids),
  });
  const agenda = createAgenda({
    local,
    repository: workouts,
    onContent: (listener) => void library.exercises.subscribe(listener),
  });
  const plan = createPlan({ local, catalog: library.exercises, ids: deps.ids, clock });
  const person = new ProfileStore(createSqliteProfile(local, userId));
  sync.subscribe(() => {
    if (sync.current().last !== 'Done') return;
    const first = history.store.repository.workouts().at(-1)?.startedAt;
    person.ensure(deps.session.current()?.displayName ?? '', first ?? now());
  });
  const { notifier: alarms, onCrash } = deps;
  const weighIn = createWeighIn({ weights: bodyWeight, settings, clock, alarms, onCrash });
  const supplements = createSupplements({ local, ids: deps.ids, clock, plan: plan.store });
  const hasSupplements = () => settings.getFlag('modules.supplements') ?? false;
  const reminders = new ReminderStore({
    others: () => (hasSupplements() ? remindersOf(supplements) : []),
    repository: createSqliteReminders({ local, ids: deps.ids, now }),
    notifier: deps.notifier,
    onCrash: deps.onCrash,
  });
  supplements.subscribe(reminders.refresh);
  let wereOn = hasSupplements();
  settings.subscribe(() => {
    if (hasSupplements() === wereOn) return;
    wereOn = !wereOn;
    reminders.refresh();
  });
  const proposals = createProposals({
    local,
    ids: deps.ids,
    clock,
    plan: plan.store,
    history: history.store.repository,
    isReturning: () => (recovery()?.percent ?? 0) > 0,
    catalog: library.exercises,
  });
  history.store.changes.subscribe(proposals.refresh);
  const arrival = new Arrival({
    isEmpty: () =>
      (plan.store.plan()?.days.length ?? 0) === 0 &&
      workout.view() === null &&
      history.store.repository.workouts().length === 0,
    onboardingStep: () => person.view()?.onboardingStep ?? null,
    isPulling: () => sync.current().last === null || sync.current().isRunning,
    sources: [person, sync, plan.store, history.store.changes, workout],
  });
  const sessions = createSqliteSessionRepository(local);
  followWorkouts({ local, workout, sessions, timers: deps.timers });
  library.exercises.subscribe(() => workout.reload());
  let stopWatching: (() => void) | null = null;
  const release = () => {
    sync.stop();
    content.stop();
    history.stop();
    settings.close();
    workout.close();
    reminders.close();
    weighIn.close();
    arrival.close();
    stopWatching?.();
  };

  return {
    userId,
    local,
    settings,
    profile: createSqliteProfileReader(local),
    sessions,
    exercises: library.exercises,
    notes: createExerciseNotes({ local, userId, clock }),
    agenda,
    workouts,
    workout,
    history: history.store,
    correction,
    plan,
    ownExercises: createOwnExercises({ local, ids: deps.ids, now }),
    person,
    bodyWeight,
    remover: createApiAccountRemover(api),
    arrival,
    reminders,
    proposals,
    supplements,
    recipes: createSqliteRecipes({ local, ids: deps.ids, now }),
    layouts: new LayoutStore(createSqliteLayouts({ local, userId, now })),
    sync,
    start() {
      if (stopWatching) return;
      const stopPhone = watch(() => {
        sync.request();
        updateContent();
      });
      const stopEdits = local.subscribe(() => sync.edited());
      stopWatching = () => {
        stopPhone();
        stopEdits();
      };
      sync.request();
      updateContent();
      history.start();
      reminders.start();
      weighIn.start();
    },
    close() {
      release();
      database.close();
    },
    erase() {
      release();
      database.erase();
    },
  };
}
