import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import { LocalDate } from '@/core/domain/LocalDate';
import { createApiAccountRemover, type AccountRemover } from '@/features/account';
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
import type { Synchronizer } from '@/features/sync';
import {
  createSqliteSessionRepository,
  createAgenda,
  createSqliteWorkoutRepository,
  CorrectionStore,
  createSqliteCorrection,
  WorkoutStore,
  type Agenda,
  type SessionRepository,
  type WorkoutRepository,
} from '@/features/workout';
import { createSqliteLayouts, LayoutStore } from '@/features/cards';
import type { HistoryStore } from '@/features/history';
import type { PlanServices } from '@/features/plan';
import type { PlanSharing } from '@/features/planSharing';
import type { ProposalStore } from '@/features/proposals';
import {
  BodyPhotoStore,
  createSqliteBodyPhotos,
  createSqliteBodyWeight,
  createSqliteProfile,
  ProfileStore,
  type Alarms,
  type BodyWeight,
  type PhotoFiles,
  type PhotoPicker,
} from '@/features/profile';
import { createSqliteRecipes, type RecipeRepository } from '@/features/recipes';
import type { SupplementStore } from '@/features/supplements';
import type { Notifier, ReminderStore } from '@/features/reminders';
import { contentLanguage } from '@/platform/i18n/i18n';
import { LocalDatabase } from '@/platform/db/LocalDatabase';
import type { AppleHealth } from '@/features/health';
import type { OpenDatabase } from '@/platform/db/DatabaseHandle';

import { Arrival } from './Arrival';
import { createWeighIn } from './createWeighIn';
import { followWorkouts } from './followWorkouts';
import { lighterWeekNow, recoveryNow, type LighterWeekMode } from './modeNow';
import { createHealth } from './createHealth';
import { createHistory } from './createHistory';
import { createPlan } from './createPlan';
import { createPlanSharing } from './createPlanSharing';
import { createProposals } from './createProposals';
import { createReminders } from './createReminders';
import { createSupplements } from './createSupplements';
import { createScopeApi, createSynchronizer, type ConnectionDependencies } from './scopeConnection';

export interface ScopeDependencies extends ConnectionDependencies {
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly open: (userId: string) => OpenDatabase;
  readonly watch: (onOpportunity: () => void) => () => void;
  /** The copy of the content in the app; tests bring their own. */
  readonly bundle?: typeof appBundle;
  readonly notifier: Notifier & Alarms;
  /** Body photos stay in files of this phone (rule 7). */
  readonly photos: { readonly files: (userId: string) => PhotoFiles; readonly picker: PhotoPicker };
  /** Apple Health of this phone; what it gives never leaves it (rule 7). */
  readonly health?: AppleHealth;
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
  readonly sharing: PlanSharing;
  readonly ownExercises: OwnExercises;
  readonly person: ProfileStore;
  readonly bodyWeight: BodyWeight;
  readonly bodyPhotos: BodyPhotoStore;
  readonly remover: AccountRemover;
  readonly arrival: Arrival;
  readonly reminders: ReminderStore;
  readonly layouts: LayoutStore;
  readonly proposals: ProposalStore;
  readonly lighterWeek: LighterWeekMode;
  readonly supplements: SupplementStore;
  readonly recipes: RecipeRepository;
  readonly sync: Synchronizer;
  /** Begins talking to the server; called after the first frame. */
  start(): void;
  close(): void;
  /** Closes and removes the data of this account from the phone. */
  erase(): void;
}

export function openAccountScope(userId: string, deps: ScopeDependencies): AccountScope {
  const { clock, open, watch } = deps;
  const database = open(userId);
  const local = new LocalDatabase(database.db, clock);
  const settings = new SettingsStore(createSqliteSettingsRepository({ local, userId, clock }));
  const api = createScopeApi(userId, deps);
  const sync = createSynchronizer(local, api, deps);
  const library = createSqliteLibrary(local, contentLanguage);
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
  const sessions = createSqliteSessionRepository(local);
  const health = createHealth({ ...deps, local, settings, sessions });
  const bodyWeight = createSqliteBodyWeight({
    local,
    ids: deps.ids,
    now,
    withHealth: health.withHealth,
  });
  const bodyPhotos = new BodyPhotoStore({
    repository: createSqliteBodyPhotos(local),
    files: deps.photos.files(userId),
    picker: deps.photos.picker,
    ids: deps.ids,
    today: () => LocalDate.fromInstant(clock.now()).toString(),
  });
  const history = createHistory({
    local,
    userId,
    bodyWeights: () => bodyWeight.all(),
    workouts,
    isWorkingOut: () => workout.view() !== null,
    breathe: () => deps.timers.breathe(),
    onCrash: deps.onCrash,
  });
  const { isReturning, lighterBy } = recoveryNow({ settings, clock, workouts });
  const workout: WorkoutStore = new WorkoutStore({
    repository: workouts,
    clock,
    ids: deps.ids,
    defer: (work) => void deps.timers.after(0, work),
    onFinished: (id) => (history.onFinished(id), health.onFinished(id)),
    lighterBy,
    hasSupersets: () => settings.getFlag('modules.supersets') ?? false,
    restSetting: () => settings.get('training.restDefault'),
    isLighterWeek: () => lighterWeek.isNow(),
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
  const reminders = createReminders({
    local,
    settings,
    supplements,
    ids: deps.ids,
    now,
    notifier: alarms,
    onCrash,
  });
  const proposals = createProposals({
    local,
    ids: deps.ids,
    clock,
    plan: plan.store,
    history: history.store.repository,
    isReturning,
    catalog: library.exercises,
  });
  const lighterWeek = lighterWeekNow({ proposals, settings, isReturning });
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
    health.close();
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
    sharing: createPlanSharing({ plan, catalog: library.exercises, api, ids: deps.ids, clock }),
    ownExercises: createOwnExercises({ local, ids: deps.ids, now }),
    person,
    bodyWeight,
    bodyPhotos,
    remover: createApiAccountRemover(api),
    arrival,
    reminders,
    proposals,
    lighterWeek,
    supplements,
    recipes: createSqliteRecipes({ local, ids: deps.ids, now }),
    layouts: new LayoutStore(createSqliteLayouts({ local, userId, now })),
    sync,
    start() {
      if (stopWatching) return;
      const stopPhone = watch(() => {
        sync.request();
        updateContent();
        health.refresh();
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
      health.refresh();
    },
    close() {
      release();
      database.close();
    },
    erase() {
      release();
      database.erase();
      bodyPhotos.erase();
    },
  };
}
