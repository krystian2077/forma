import type { IdGenerator } from '@/core/application/IdGenerator';

import {
  addExercise,
  addSet,
  clear,
  erase,
  finished,
  lengthen,
  moveExercise,
  pressKey,
  removeSet,
  startAt,
  stopTyping,
  touch,
  type Correction,
  type Place,
} from '../domain/correction';
import type { Key } from '../domain/setDraft';
import type { CorrectionRepository } from './correction';

interface CorrectionDependencies {
  readonly repository: CorrectionRepository;
  readonly ids: IdGenerator;
  /** The exercises that the workout has now, or had before. */
  readonly onCorrected: (exerciseIds: readonly string[]) => void;
}

/** A finished workout being corrected, on a copy: until "Gotowe" nothing is written (D-39). */
export class CorrectionStore {
  private current: Correction | null = null;
  private before: Correction | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: CorrectionDependencies) {}

  readonly view = (): Correction | null => this.current;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** False when the workout is gone, or was never finished. */
  open(id: string): boolean {
    this.before = this.deps.repository.load(id);
    this.change(this.before);
    return this.before !== null;
  }

  cancel(): void {
    this.before = null;
    this.change(null);
  }

  /** False while a set is half typed. */
  canSave(): boolean {
    return this.current !== null && finished(this.current) !== null;
  }

  save(): boolean {
    const { current, before } = this;
    const result = current && finished(current);
    if (!current || !before || !result) return false;
    this.deps.repository.save(
      current,
      result,
      before.exercises.flatMap(({ sets }) => sets.flatMap(({ ids }) => Object.values(ids))),
    );
    // Exercises are only added here, so these are the ones from before as well.
    this.settle(current.exercises);
    return true;
  }

  /** The workout as if it had never been. */
  remove(): void {
    const { before } = this;
    if (!before) return;
    this.deps.repository.remove(before.id);
    this.settle(before.exercises);
  }

  /** False when the key has no place in the field. */
  press(key: Key): boolean {
    if (!this.current) return false;
    const { correction, isRefused } = pressKey(this.current, key);
    this.change(correction);
    return !isRefused;
  }

  readonly erase = (): void => this.update(erase);
  readonly clear = (): void => this.update(clear);
  readonly touch = (place: Place): void => this.update((now) => touch(now, place));
  readonly stopTyping = (): void => this.update(stopTyping);
  readonly removeSet = (exercise: string, set: string): void =>
    this.update((now) => removeSet(now, exercise, set));
  readonly addSet = (exercise: string): void =>
    this.update((now) => addSet(now, exercise, this.deps.ids.next()));
  readonly move = (from: number, to: number): void =>
    this.update((now) => moveExercise(now, from, to));
  readonly startAt = (date: Date): void => this.update((now) => startAt(now, date));
  readonly lengthen = (minutes: number): void => this.update((now) => lengthen(now, minutes));

  /** With its first set ready to be typed. */
  addExercise(exerciseId: string): void {
    const described = this.deps.repository.describe(exerciseId);
    if (!described) return;
    const key = this.deps.ids.next();
    const exercise = { ...described, key, exerciseId, isNew: true, sets: [] };
    this.update((now) => addSet(addExercise(now, exercise), key, this.deps.ids.next()));
  }

  private update(work: (correction: Correction) => Correction): void {
    if (this.current) this.change(work(this.current));
  }

  private settle(exercises: Correction['exercises']): void {
    this.before = null;
    this.deps.onCorrected(exercises.map(({ exerciseId }) => exerciseId));
    this.change(null);
  }

  private change(next: Correction | null): void {
    if (next === this.current) return;
    this.current = next;
    this.listeners.forEach((listener) => listener());
  }
}
