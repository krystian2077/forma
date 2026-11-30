import type { IdGenerator } from '@/core/application/IdGenerator';
import type { IsoWeekday } from '@/core/domain/LocalDate';

import * as days from '../domain/planDay';
import type { PlanDay, PlanItem } from '../domain/planDay';
import { toPlanItem, type ProgramItem } from '../domain/program';
import { join, split, tidy } from '../domain/superset';
import type { PlanExercises, PlanRepository } from './ports';

interface EditorDependencies {
  readonly repository: PlanRepository;
  readonly exercises: PlanExercises;
  readonly ids: IdGenerator;
}

/** A day being edited, on a copy: until "Zapisz" nothing is written. */
export class DayEditor {
  private current: PlanDay | null = null;
  private isKnown = false;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: EditorDependencies) {}

  readonly view = (): PlanDay | null => this.current;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** False when the day is gone. */
  open(id: string): boolean {
    const day = this.deps.repository.day(id);
    this.isKnown = day !== null;
    this.show(day);
    return this.isKnown;
  }

  openNew(weekday: IsoWeekday | null): void {
    this.isKnown = false;
    const weekdays = weekday === null ? [] : [weekday];
    this.show({ id: this.deps.ids.next(), name: '', weekdays, items: [] });
  }

  /** A new day cannot be deleted, because there is nothing yet. */
  isNew(): boolean {
    return !this.isKnown;
  }

  readonly close = (): void => this.show(null);

  canSave(): boolean {
    return this.current !== null && days.isComplete(this.current);
  }

  save(): boolean {
    if (!this.current || !this.canSave()) return false;
    this.deps.repository.saveDay(this.current);
    this.show(null);
    return true;
  }

  remove(): void {
    if (this.current && this.isKnown) this.deps.repository.removeDay(this.current.id);
    this.show(null);
  }

  item(id: string): PlanItem | null {
    return this.current?.items.find((one) => one.id === id) ?? null;
  }

  has(exerciseId: string): boolean {
    return this.current?.items.some((one) => one.exerciseId === exerciseId) ?? false;
  }

  readonly rename = (name: string): void => this.update((day) => days.rename(day, name));
  readonly toggle = (weekday: IsoWeekday): void =>
    this.update((day) => days.toggleWeekday(day, weekday));
  readonly move = (from: number, to: number): void =>
    this.update((day) => tidy(days.moveItem(day, from, to)));
  readonly removeItem = (id: string): void => this.update((day) => tidy(days.removeItem(day, id)));
  /** With the exercise after it. */
  readonly join = (id: string): void => this.update((day) => join(day, id));
  readonly split = (id: string): void => this.update((day) => split(day, id));
  readonly change = (id: string, change: Partial<PlanItem>): void =>
    this.update((day) => days.changeItem(day, id, change));

  add(exerciseId: string): boolean {
    const exercise = this.deps.exercises.find(exerciseId);
    if (!exercise) return false;
    const item = days.newItem({
      id: this.deps.ids.next(),
      exerciseId,
      setType: exercise.setType,
    });
    this.update((day) => days.addItem(day, item));
    return true;
  }

  /** A draft that never becomes a day: the workout one is about to do (Zacznę od razu). */
  openDraft(name: string, items: readonly Pick<PlanItem, 'exerciseId' | 'sets' | 'reps'>[]): void {
    this.openNew(null);
    this.rename(name);
    for (const { exerciseId, sets, reps } of items) {
      if (!this.add(exerciseId)) continue;
      const last = this.current?.items.at(-1);
      if (last) this.change(last.id, { sets, reps });
    }
  }

  /** How many of them the library knew. */
  addAll(items: readonly ProgramItem[]): number {
    const known = items.flatMap((item) => {
      const exercise = this.deps.exercises.byKey(item.exercise);
      if (!exercise) return [];
      const { id: exerciseId, setType } = exercise;
      return [toPlanItem(item, days.newItem({ id: this.deps.ids.next(), exerciseId, setType }))];
    });
    this.update((day) => known.reduce(days.addItem, day));
    return known.length;
  }

  replace(id: string, exerciseId: string): boolean {
    const exercise = this.deps.exercises.find(exerciseId);
    const item = this.item(id);
    if (!exercise || !item) return false;
    this.change(id, days.replaced(item, exerciseId, exercise.setType));
    return true;
  }

  private update(work: (day: PlanDay) => PlanDay): void {
    if (this.current) this.show(work(this.current));
  }

  private show(next: PlanDay | null): void {
    if (next === this.current) return;
    this.current = next;
    this.listeners.forEach((listener) => listener());
  }
}
