export const CATEGORIES = ['breakfast', 'lunch', 'snack', 'afterWorkout'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Ingredient {
  readonly name: string;
  /** Thousandths of the unit; zero is "to taste". */
  readonly qty: number;
  readonly unit: string;
}

export interface RecipeForm {
  readonly title: string;
  readonly category: Category;
  readonly minutes: number;
  readonly servings: number;
  /** For one serving; null when nobody counted. */
  readonly kcal: number | null;
  readonly protein: number | null;
  readonly carbs: number | null;
  readonly fat: number | null;
  readonly ingredients: readonly Ingredient[];
  readonly steps: readonly string[];
}

export interface Recipe extends RecipeForm {
  readonly id: string;
}

export const THOUSAND = 1000;
const SMALL = 10;
const FIVE = 5;
const EXACT_UNITS = /^(g|ml)$/i;
const METRIC_UNITS = /^(kg|dag|l)$/i;

/** Fine where it is little: half a spoon of salt for four is an eighth for one, not a half. */
function spoonStep(exact: number): number {
  if (exact < THOUSAND) return THOUSAND / 8;
  return exact < 4 * THOUSAND ? THOUSAND / 4 : THOUSAND / 2;
}

/** Never up by more than a quarter: too much salt cannot be taken out again. */
const MOST_MORE = 1.25;

function rounded(value: number, step: number): number {
  const nearest = Math.round(value / step) * step;
  const careful = nearest > value * MOST_MORE ? Math.floor(value / step) * step : nearest;
  return Math.max(step, careful);
}

/** A quantity for another number of servings, rounded to what can be measured in a kitchen. */
export function scaled({ qty, unit }: Ingredient, from: number, to: number): number {
  if (qty === 0 || from === to) return qty;
  const exact = (qty * to) / from;
  if (EXACT_UNITS.test(unit)) {
    return rounded(exact, (exact < SMALL * THOUSAND ? 1 : FIVE) * THOUSAND);
  }
  return rounded(exact, METRIC_UNITS.test(unit) ? THOUSAND / 20 : spoonStep(exact));
}

const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Polish words change their ends, so the beginning of a word is enough. */
const STEM = 4;

/** What a step speaks about: "Kurczaka pokrój" means "Pierś z kurczaka". */
export function ingredientsOf(
  step: string,
  ingredients: readonly Ingredient[],
): readonly Ingredient[] {
  const words = plain(step).match(/[a-z]+/g) ?? [];
  const isNamed = (stem: string) => words.some((word) => word.startsWith(stem));
  return ingredients.filter(({ name }) =>
    (plain(name).match(/[a-z]{3,}/g) ?? []).some((word) => isNamed(word.slice(0, STEM))),
  );
}

const HOUR = 3600;
const MINUTE = 60;

/** Nothing is cooked for longer, and the server takes no endless number. */
const LONGEST = 24 * HOUR;
const TIME = /(?:\d+(?:[.,]\d+)?\s*[-–—]\s*)?(\d+(?:[.,]\d+)?)\s*(min|godz|h\b|sek|s\b)[a-z]*\.?/;
const REST = /^\s*(?:i\s+)?(\d+)\s*min/;

const secondsOf = (number = '', unit = ''): number => {
  const seconds = unit === 'min' ? MINUTE : /^[gh]/.test(unit) ? HOUR : 1;
  return Math.round(Number(number.replace(',', '.')) * seconds);
};

/** A time named in a step, in seconds; of "5–6 min" the longer one. */
export function timerOf(step: string): number | null {
  const text = plain(step);
  const match = TIME.exec(text);
  if (!match) {
    if (/\bpol godziny\b/.test(text)) return HOUR / 2;
    return /\bgodzine\b/.test(text) ? HOUR : null;
  }
  const isHours = /^[gh]/.test(match[2] ?? '');
  const rest = isHours ? REST.exec(text.slice(match.index + match[0].length)) : null;
  const seconds = secondsOf(match[1], match[2]) + (rest ? secondsOf(rest[1], 'min') : 0);
  return seconds > 0 ? Math.min(LONGEST, seconds) : null;
}

/** For a day of training: the one after a workout with the most protein. */
export function recommended(recipes: readonly Recipe[]): Recipe | null {
  const fitting = recipes.filter(({ category }) => category === 'afterWorkout');
  return [...fitting].sort((a, b) => (b.protein ?? 0) - (a.protein ?? 0))[0] ?? null;
}

/** By the name of the recipe, or of something that is in it. */
export function found(
  recipes: readonly Recipe[],
  query: string,
  category: Category | null,
): readonly Recipe[] {
  const text = plain(query.trim());
  return recipes.filter(
    (recipe) =>
      (category === null || recipe.category === category) &&
      [recipe.title, ...recipe.ingredients.map(({ name }) => name)].some((name) =>
        plain(name).includes(text),
      ),
  );
}

export const isComplete = ({ title }: RecipeForm): boolean => title.trim() !== '';
