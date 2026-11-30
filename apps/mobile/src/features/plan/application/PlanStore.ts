import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import { LocalDate, type IsoWeekday } from '@/core/domain/LocalDate';

import { addItem, newItem, replaced, type PlanDay } from '../domain/planDay';
import {
  freeWeekday,
  toPlanItem,
  weekdaysOfDays,
  type Program,
  type ProgramDay,
} from '../domain/program';
import { moveInWeek } from '../domain/week';
import type { ArchivedPlan, Plan, PlanExercises, PlanRepository } from './ports';

export interface PlanDependencies {
  readonly repository: PlanRepository;
  readonly exercises: PlanExercises;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

interface Cached {
  readonly plan: Plan | null;
  readonly archived: readonly ArchivedPlan[];
  readonly programs: readonly Program[];
}

/** The plan and what can be done with it. Read again only after something changed. */
export class PlanStore {
  private cached: Cached | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: PlanDependencies) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  readonly plan = (): Plan | null => this.read().plan;
  readonly archived = (): readonly ArchivedPlan[] => this.read().archived;
  readonly programs = (): readonly Program[] => this.read().programs;

  /** A plan, a day or the library changed, here or on another phone. */
  readonly refresh = (): void => {
    this.cached = null;
    this.listeners.forEach((listener) => listener());
  };

  has(exerciseId: string): boolean {
    const days = this.plan()?.days ?? [];
    return days.some(({ items }) => items.some((item) => item.exerciseId === exerciseId));
  }

  /** At the end of the day, with the sets and repetitions one chose. */
  add(
    dayId: string,
    exerciseId: string,
    how: Partial<Pick<PlanDay['items'][number], 'sets' | 'reps'>>,
  ): boolean {
    const day = this.deps.repository.day(dayId);
    const exercise = this.deps.exercises.find(exerciseId);
    if (!day || !exercise) return false;
    const id = this.deps.ids.next();
    const item = newItem({ id, exerciseId, setType: exercise.setType });
    this.deps.repository.saveDay(addItem(day, { ...item, ...how }));
    return true;
  }

  /** In the plan for good, not only in the workout that is running. */
  replace(itemId: string, exerciseId: string): boolean {
    const found = this.deps.repository.item(itemId);
    const exercise = this.deps.exercises.find(exerciseId);
    if (!found || !exercise) return false;
    const { day } = found;
    const items = day.items.map((item) =>
      item.id === itemId ? replaced(item, exerciseId, exercise.setType) : item,
    );
    this.deps.repository.saveDay({ ...day, items });
    return true;
  }

  /** Null when nothing in the day is known to the library. */
  take(program: Program, key: string): PlanDay | null {
    const day = program.days.find((one) => one.key === key);
    const taken = (this.plan()?.days ?? []).flatMap(({ weekdays }) => weekdays);
    const weekday = freeWeekday(program, key, taken);
    const copy = day ? this.copy(day, weekday === null ? [] : [weekday]) : null;
    if (!copy || copy.items.length === 0) return null;
    this.deps.repository.saveDay(copy);
    return copy;
  }

  /** False before the library has arrived: a plan without exercises would be worse than none. */
  use(program: Program): boolean {
    const weekdays = weekdaysOfDays(program);
    const days = program.days.map((day, index) => this.copy(day, weekdays[index] ?? []));
    if (days.some(({ items }) => items.length === 0)) return false;
    this.deps.repository.begin(program, days, LocalDate.fromInstant(this.deps.clock.now()));
    return true;
  }

  /** At the end of the plan; without one they begin it. */
  addDays(days: readonly Omit<PlanDay, 'id'>[]): void {
    days.forEach((day) => this.deps.repository.saveDay({ ...day, id: this.deps.ids.next() }));
  }

  /** An item as it is made by default; null for an exercise nobody knows. */
  newItem(exerciseId: string): PlanDay['items'][number] | null {
    const exercise = this.deps.exercises.find(exerciseId);
    const id = this.deps.ids.next();
    return exercise ? newItem({ id, exerciseId, setType: exercise.setType }) : null;
  }

  /** Another day of the week for one training. */
  move(place: { readonly id: string; readonly from: IsoWeekday }, to: IsoWeekday): void {
    moveInWeek(this.plan()?.days ?? [], place, to).forEach((day) =>
      this.deps.repository.saveDay(day),
    );
  }

  restore(planId: string): void {
    this.deps.repository.restore(planId);
  }

  private copy({ name, items }: ProgramDay, weekdays: readonly IsoWeekday[]): PlanDay {
    const known = items.flatMap((item) => {
      const exercise = this.deps.exercises.byKey(item.exercise);
      return exercise ? [{ item, exercise }] : [];
    });
    return {
      id: this.deps.ids.next(),
      name,
      weekdays,
      items: known.map(({ item, exercise }) => {
        const id = this.deps.ids.next();
        return toPlanItem(
          item,
          newItem({ id, exerciseId: exercise.id, setType: exercise.setType }),
        );
      }),
    };
  }

  private read(): Cached {
    const { repository } = this.deps;
    this.cached ??= {
      plan: repository.current(),
      archived: repository.archived(),
      programs: repository.programs(),
    };
    return this.cached;
  }
}
