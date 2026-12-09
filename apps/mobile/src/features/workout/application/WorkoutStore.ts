import { Listeners } from '@/core/application/Listeners';
import { createId } from '@/core/domain/Id';
import type { Reserve } from '@/core/domain/Reserve';

import { loadOf, nextStep, press, type CellKey, type Key } from '../domain/setDraft';
import { isSameSlot, type Slot } from '../domain/setGrid';
import {
  afterRemoving,
  afterSaving,
  draftIn,
  edits,
  patch,
  placeFor,
  setToSave,
  startEditing,
  stopEditing,
  swappedProgress,
  withDraft,
  withReserve,
  withSaved,
  type ExerciseState,
} from './exerciseState';
import { LastValues, loadRunning, ProgressKeeper } from './progress';
import { changeLoad, SetKinds } from './setKinds';
import { outcomeOf } from './outcome';
import { append, begin, type StartResult } from './begin';
import type { PrimaryResult, SavedEvent, Undo, WorkoutDependencies } from './workoutContract';
import { createView, nextIndex, progressOf, withState, type WorkoutView } from './workoutView';
import type { Running } from './running';
import type { StoredSet } from './workout';

/** The running workout. Every saved set is in the database before the screen shows it as done. */
export class WorkoutStore {
  private running: Running | null = null;
  private undoable: Undo | null = null;
  private cached: WorkoutView | null = null;
  readonly kinds: SetKinds;
  private readonly keeper: ProgressKeeper;
  readonly last: LastValues;
  private readonly listeners = new Listeners();
  private readonly saved = new Listeners<SavedEvent>();

  constructor(private readonly deps: WorkoutDependencies) {
    this.last = new LastValues(deps.repository, (day) => deps.lighterBy?.(day) ?? 0);
    this.keeper = new ProgressKeeper(deps, () => this.running);
    this.kinds = new SetKinds(deps.clock, {
      update: (change) => this.update(change),
      state: () => this.state(),
      primary: () => this.primary(),
    });
    this.load();
  }

  readonly view = (): WorkoutView | null => this.cached;

  readonly subscribe = this.listeners.add;

  readonly onSaved = this.saved.add;

  start = (planDayId: string, minutes: number | null = null): StartResult =>
    this.begin((repository) => repository.blueprint(planDayId), minutes);

  /** A workout that is in no plan. */
  startWith = (name: string, exerciseIds: readonly string[]): StartResult =>
    this.begin((repository) => repository.freeBlueprint(name, exerciseIds));

  /** One more exercise, and it is the one to do now. */
  append(exerciseId: string): boolean {
    if (!this.running || !append(this.deps, this.running.workout.id, exerciseId)) return false;
    this.reload();
    this.go(this.running.states.length - 1);
    return true;
  }

  /** Reads the workout again, for example after a change from another phone. */
  reload(): void {
    this.keeper.flush();
    this.undoable = null;
    this.last.forget();
    this.load();
    this.announce();
  }

  /** False when the key has no place in the field. */
  press(key: Key): boolean {
    const state = this.state();
    const draft = state && draftIn(state);
    if (!state || !draft) return false;
    const result = press(draft, key);
    if (!result.isRefused) this.update(() => withDraft(state, result.draft));
    return !result.isRefused;
  }

  readonly backspace = (): void => this.update(edits.backspace);

  readonly clear = (): void => this.update(edits.clear);

  readonly focus = (cell: CellKey): void => this.update((state) => edits.focus(state, cell));

  primary(): PrimaryResult {
    const state = this.state();
    const draft = state && draftIn(state);
    if (!state || !draft) return { kind: 'none' };
    const step = nextStep(draft);
    if (step.kind === 'wait') return { kind: 'none' };
    if (step.kind !== 'save') {
      this.update(edits.moveOn);
      return { kind: 'moved' };
    }
    return this.save(state);
  }

  /** "Jak seria 1", or values said aloud. */
  fill(values: Parameters<typeof loadOf>[0] | undefined = this.cached?.repeat?.values): void {
    if (values) this.update((state) => edits.fill(changeLoad(state, loadOf(values)), values));
  }

  readonly addSet = (): void =>
    this.update((state) => patch(state, { extra: state.progress.extra + 1 }));

  readonly addWarmup = (): void =>
    this.update((state) => patch(state, { openWarmups: state.progress.openWarmups + 1 }));

  readonly edit = (slot: Slot): void => this.update((state) => startEditing(state, slot));

  readonly stopEditing = (): void => this.update(stopEditing);

  remove(slot: Slot): void {
    const state = this.state();
    const set = state?.exercise.saved.find((one) => isSameSlot(slot, one));
    if (!this.running || !state || !set) return;
    const { index } = this.running;
    this.commit(afterRemoving(state, set), () =>
      this.deps.repository.deleteSet(state.exercise.id, set),
    );
    this.undoable = { index, set, extra: state.progress.extra };
    this.announce();
  }

  undo(): void {
    const undo = this.undoable;
    const state = undo && this.running?.states[undo.index];
    if (!undo || !state) return;
    this.undoable = null;
    const set = placeFor(state, undo.set);
    const restored = withSaved(state, [...state.exercise.saved, set]);
    this.saveIn(state, { state: patch(restored, { extra: undo.extra }), set });
  }

  /** The reserve of the set saved last; the same once more takes it back. */
  rate(reserve: Reserve): void {
    const state = this.state();
    const rated = state && withReserve(state, reserve);
    if (state && rated) this.saveIn(state, rated);
  }

  forgetUndo(): void {
    this.undoable = null;
    this.announce();
  }

  go(index: number): void {
    if (!this.running?.states[index] || index === this.running.index) return;
    this.undoable = null;
    this.running = { ...this.running, index };
    this.keeper.later();
    this.announce();
  }

  readonly next = (): number | null => this.running && nextIndex(this.running);

  skip(): void {
    this.setSkipped(true);
    const next = this.next();
    if (next !== null) this.go(next);
  }

  readonly unskip = (): void => this.setSkipped(false);

  /** A saved set belongs to the exercise it was done in: then the other one is done after it. */
  swap(exerciseId: string): boolean {
    const state = this.state();
    if (!state || !this.deps.repository.knows(exerciseId)) return false;
    if (state.exercise.saved.length > 0) {
      this.setSkipped(true);
      return this.append(exerciseId);
    }
    this.commit({ ...state, progress: swappedProgress(state.progress) }, () =>
      this.deps.repository.swap(state.exercise.id, exerciseId),
    );
    this.reload();
    return true;
  }

  /** The account is being closed: writes what still waits, then touches nothing. */
  close(): void {
    this.keeper.flush();
    this.running = null;
    this.listeners.clear();
  }

  /** A workout without a single set leaves no trace. A forgotten one ended with its last set. */
  finish(at: Date = this.deps.clock.now()): 'finished' | 'discarded' {
    const status = this.cached?.isEmpty === false ? 'finished' : 'discarded';
    this.end(status, at);
    return status;
  }

  readonly discard = (): void => this.end('discarded', this.deps.clock.now());

  private begin(read: Parameters<typeof begin>[1], minutes: number | null = null): StartResult {
    const result = this.running ? 'AlreadyActive' : begin(this.deps, read, minutes);
    if (result === 'Started') this.reload();
    return result;
  }

  private save(state: ExerciseState): PrimaryResult {
    const set = setToSave(state, {
      at: this.deps.clock.now(),
      newId: () => createId(this.deps.ids.next()),
    });
    if (!set) return { kind: 'none' };
    const isUpdate = state.progress.editing !== null;
    const after = afterSaving(state, set);
    this.saveIn(state, { state: after, set });
    if (isUpdate) return { kind: 'updated' };
    const { event, result } = outcomeOf(this.running, after, set);
    this.saved.tell(event);
    return result;
  }

  private setSkipped(isSkipped: boolean): void {
    const state = this.state();
    if (!state) return;
    this.commit({ ...state, exercise: { ...state.exercise, isSkipped } }, () =>
      this.deps.repository.setSkipped(state.exercise.id, isSkipped),
    );
  }

  private end(status: 'finished' | 'discarded', at: Date): void {
    if (!this.running) return;
    const { id } = this.running.workout;
    this.deps.repository.close(id, status, at);
    this.running = null;
    this.undoable = null;
    // Before the screens hear of it: what they show next is already counted.
    if (status === 'finished') this.deps.onFinished?.(id);
    this.announce();
  }

  private load(): void {
    this.running = loadRunning(this.deps.repository);
    this.cached = this.createView();
  }

  private state(): ExerciseState | null {
    return this.running?.states[this.running.index] ?? null;
  }

  private update(change: (state: ExerciseState) => ExerciseState): void {
    const state = this.state();
    if (!this.running || !state) return;
    const next = change(state);
    if (next !== state) this.replace(next);
  }

  private replace(state: ExerciseState): void {
    if (!this.running) return;
    this.running = withState(this.running, state);
    this.keeper.later();
    this.announce();
  }

  private saveIn({ exercise }: ExerciseState, next: { state: ExerciseState; set: StoredSet }) {
    this.commit(next.state, () => this.deps.repository.saveSet(exercise.id, next.set));
  }

  /** The stored set and the progress that belongs to it: both or neither. */
  private commit(state: ExerciseState, write: () => void): void {
    if (!this.running) return;
    const running = withState(this.running, state);
    this.deps.repository.atomically(() => {
      write();
      this.deps.repository.keepProgress(running.workout.id, progressOf(running));
    });
    this.running = running;
    this.announce();
  }

  private announce(): void {
    this.cached = this.createView();
    this.listeners.tell();
  }

  private createView(): WorkoutView | null {
    if (!this.running) return null;
    const canUndo = this.undoable?.index === this.running.index;
    return createView(this.running, { canUndo, last: this.last.of, before: this.cached });
  }
}
