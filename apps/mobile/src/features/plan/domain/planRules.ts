import type { Muscle } from '@/core/domain/Muscle';

/**
 * The quality rules of programs (docs/11 §2), the same as `program_rules.py` on the server;
 * `content/rules_cases.json` keeps both together. Volumes are counted in quarters of a set, so
 * nothing is ever rounded on the way.
 */
export interface RuledExercise {
  readonly equipment: string;
  readonly primary_muscles: readonly Muscle[];
  readonly secondary_muscles: readonly Muscle[];
}

export interface RuledItem {
  readonly exercise: string;
  readonly sets: number;
  readonly reps: readonly number[] | null;
}

export interface RuledDay {
  readonly key: string;
  readonly items: readonly RuledItem[];
}

export interface RuledProgram {
  readonly goal: 'strength' | 'physique' | 'fitness';
  readonly days_per_week: number;
  readonly equipment: readonly string[];
  readonly days: readonly RuledDay[];
}

type Exercises = Readonly<Record<string, RuledExercise>>;
export type Part = keyof typeof PARTS;

const QUARTERS = 4;
export const MIN_SETS = 10;
const MIN_DAYS_PER_PART = 2;
const MIN_ITEMS = 3;
const MAX_ITEMS = 6;

const PARTS = {
  chest: ['chest'],
  back: ['lats', 'upper_back', 'traps', 'lower_back'],
  shoulders: ['shoulders_front', 'shoulders_side', 'shoulders_rear'],
  legs: ['quads', 'hamstrings', 'adductors', 'calves'],
  glutes: ['glutes', 'abductors'],
} as const satisfies Record<string, readonly Muscle[]>;
const PART_NAMES = Object.keys(PARTS) as Part[];

// The lower back supports almost everything, so it counts for half (docs/09 §7).
const HALF: readonly Muscle[] = ['lower_back'];
const PUSH: readonly Muscle[] = ['chest', 'shoulders_front', 'shoulders_side', 'triceps'];
const PULL: readonly Muscle[] = ['lats', 'upper_back', 'traps', 'shoulders_rear', 'biceps'];

const isOf = (part: Part, muscle: Muscle): boolean =>
  PARTS[part].some((member) => member === muscle);

const itemsOf = (days: readonly RuledDay[]): RuledItem[] => days.flatMap(({ items }) => items);

/** A program with fewer days than trainings repeats them: A, B, A. */
const weekOf = ({ days, days_per_week: count }: RuledProgram): RuledDay[] =>
  Array.from({ length: count }, (_, index) => days[index % days.length]).filter(
    (day) => day !== undefined,
  );

export interface Measure {
  readonly parts: Readonly<Record<Part, { readonly sets: number; readonly days: number }>>;
  readonly push: number;
  readonly pull: number;
}

class Review {
  private readonly week: readonly RuledDay[];

  constructor(
    private readonly program: RuledProgram,
    private readonly exercises: Exercises,
  ) {
    this.week = weekOf(program);
  }

  violations(): string[] {
    const unknown = this.unknown();
    if (unknown.length > 0) return unknown;
    const found = [...this.shape(), ...this.equipment(), ...this.balance()];
    if (this.program.goal === 'physique') found.push(...this.frequency(), ...this.volume());
    return found;
  }

  private unknown(): string[] {
    return itemsOf(this.program.days)
      .filter(({ exercise }) => !Object.hasOwn(this.exercises, exercise))
      .map(({ exercise }) => `unknown_exercise:${exercise}`);
  }

  private shape(): string[] {
    const { days } = this.program;
    const sizes = days
      .filter(({ items }) => items.length < MIN_ITEMS || items.length > MAX_ITEMS)
      .map(({ key }) => `day_size:${key}`);
    const reps = itemsOf(days)
      .filter((item) => item.reps && (item.reps[0] ?? 0) >= (item.reps[1] ?? 0))
      .map(({ exercise }) => `reps:${exercise}`);
    return [...sizes, ...reps];
  }

  private equipment(): string[] {
    return itemsOf(this.program.days)
      .map((item) => this.of(item).equipment)
      .filter((name) => !this.program.equipment.includes(name))
      .map((name) => `equipment:${name}`);
  }

  private balance(): string[] {
    const { push, pull } = this.measure();
    // 0.8 ≤ push / pull ≤ 1.25 in whole numbers.
    return push * 5 >= pull * 4 && push * 4 <= pull * 5 ? [] : ['push_pull'];
  }

  private frequency(): string[] {
    const { parts } = this.measure();
    return PART_NAMES.filter((part) => parts[part].days < MIN_DAYS_PER_PART).map(
      (part) => `frequency:${part}`,
    );
  }

  private volume(): string[] {
    const { parts } = this.measure();
    return PART_NAMES.filter((part) => parts[part].sets < MIN_SETS).map((part) => `volume:${part}`);
  }

  measure(): Measure {
    const parts = Object.fromEntries(
      PART_NAMES.map((part) => [part, { sets: this.roundedSets(part), days: this.daysWith(part) }]),
    ) as Measure['parts'];
    return { parts, push: this.setsOf(PUSH), pull: this.setsOf(PULL) };
  }

  private daysWith(part: Part): number {
    return this.week.filter(({ items }) =>
      items.some((item) => this.of(item).primary_muscles.some((muscle) => isOf(part, muscle))),
    ).length;
  }

  private roundedSets(part: Part): number {
    const quarters = itemsOf(this.week).reduce(
      (sum, item) => sum + item.sets * this.weight(item, part),
      0,
    );
    return Math.floor((quarters + QUARTERS / 2) / QUARTERS);
  }

  /** One set counts once per part, through its most involved muscle. */
  private weight(item: RuledItem, part: Part): number {
    const { primary_muscles: main, secondary_muscles: helping } = this.of(item);
    const quartersOf = (muscles: readonly Muscle[], full: number) =>
      muscles
        .filter((muscle) => isOf(part, muscle))
        .map((muscle) => (HALF.includes(muscle) ? full / 2 : full));
    return Math.max(0, ...quartersOf(main, QUARTERS), ...quartersOf(helping, QUARTERS / 2));
  }

  private setsOf(group: readonly Muscle[]): number {
    return itemsOf(this.week)
      .filter((item) => {
        const [first] = this.of(item).primary_muscles;
        return first !== undefined && group.includes(first);
      })
      .reduce((sum, { sets }) => sum + sets, 0);
  }

  private of({ exercise }: RuledItem): RuledExercise {
    const found = this.exercises[exercise];
    if (!found) throw new Error(`Unknown exercise ${exercise}`);
    return found;
  }
}

/** Codes such as `volume:chest`, sorted; an empty list means a good program. */
export const violations = (program: RuledProgram, exercises: Exercises): string[] =>
  [...new Set(new Review(program, exercises).violations())].sort();

/** The numbers behind the rules. */
export const measureOf = (program: RuledProgram, exercises: Exercises): Measure =>
  new Review(program, exercises).measure();
