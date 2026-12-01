import { plainNumbers } from './measure';
import { THOUSAND, type Ingredient } from './recipe';

const BULLET = /^\s*(?:[-–—•*·]|\d{1,2}[.)](?=\s))\s*/;
const NUMBER = String.raw`\d+\s*/\s*\d+|\d+(?:[.,]\d+)?`;
// The server takes 20 letters of a unit, and no real one has more.
const UNIT = String.raw`kg|dag|ml|g|l|łyż\p{L}{0,14}|szkl\p{L}{0,14}|szt\p{L}{0,14}\.?|ząb\p{L}{0,14}|opak\p{L}{0,14}\.?|szczyp\p{L}{0,14}|plast\p{L}{0,14}|garś\p{L}{0,14}|pusz\p{L}{0,14}|kost\p{L}{0,14}`;
const FIRST = new RegExp(`^(${NUMBER})\\s*(${UNIT})?(?=\\s)\\s*(\\p{L}.*)$`, 'iu');
const LAST = new RegExp(`^(.*\\p{L}.*?)[\\s,:–—-]+(${NUMBER})\\s*(${UNIT})?$`, 'iu');
const LONGEST_INGREDIENT = 70;
const LONGEST_NAME = 200;
const LONGEST_STEP = 4000;
const LONGEST_TITLE = 100;
const MOST = 100;
const MOST_THOUSANDTHS = 1_000_000_000;

const clean = (line: string): string => line.replace(BULLET, '').trim();

function thousandths(text: string): number {
  const [over = '', under] = text.split('/');
  const value = Number(over.replace(',', '.')) / (under ? Number(under) : 1);
  return Number.isFinite(value) ? Math.min(MOST_THOUSANDTHS, Math.round(value * THOUSAND)) : 0;
}

/** "400 g kurczaka", "Kurczak 400 g", or just "Sól". */
export function parseIngredient(line: string): Ingredient {
  const text = plainNumbers(clean(line));
  const first = FIRST.exec(text);
  if (first) {
    const [, qty = '', unit = '', name = ''] = first;
    return { name: name.trim().slice(0, LONGEST_NAME), qty: thousandths(qty), unit };
  }
  const last = LAST.exec(text);
  if (last) {
    const [, name = '', qty = '', unit = ''] = last;
    return { name: name.trim().slice(0, LONGEST_NAME), qty: thousandths(qty), unit };
  }
  return { name: clean(line).slice(0, LONGEST_NAME), qty: 0, unit: '' };
}

const linesOf = (text: string): readonly string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => clean(line) !== '');

export const parseIngredients = (text: string): readonly Ingredient[] =>
  linesOf(text).slice(0, MOST).map(parseIngredient);

export const parseSteps = (text: string): readonly string[] =>
  linesOf(text)
    .slice(0, MOST)
    .map((line) => clean(line).slice(0, LONGEST_STEP));

/** The way it was written, for correcting. */
export const ingredientText = ({ name, qty, unit }: Ingredient): string =>
  qty === 0 ? name : `${name} ${String(qty / THOUSAND).replace('.', ',')} ${unit}`.trim();

export interface PastedRecipe {
  readonly title: string;
  readonly minutes: number | null;
  readonly servings: number | null;
  readonly ingredients: string;
  readonly steps: string;
}

const INGREDIENTS_HEADER = /^(składniki|ingredients)/i;
const STEPS_HEADER = /^(przygotowanie|wykonanie|sposób|kroki|instructions|method)/i;

type Place = 'top' | 'ingredients' | 'steps';

const isIngredient = (line: string): boolean =>
  line.length <= LONGEST_INGREDIENT && !/[.!]$/.test(line) && parseIngredient(line).qty > 0;

/** Where a line belongs when nothing above it says so. */
function placeOf(line: string, place: Place): Place {
  if (place !== 'top') return place;
  return isIngredient(line) ? 'ingredients' : 'steps';
}

const headerOf = (line: string): Place | null => {
  if (INGREDIENTS_HEADER.test(line)) return 'ingredients';
  return STEPS_HEADER.test(line) ? 'steps' : null;
};

const numberBefore = (text: string, word: string): number | null => {
  const match = new RegExp(`(\\d{1,3})\\s*${word}`, 'i').exec(text);
  return match ? Number(match[1]) : null;
};

const MINUTES = 60;

/** "1 godz. 30 min" is ninety; null when nothing is said. */
function minutesIn(text: string): number | null {
  const hours = numberBefore(text, '(?:godz|h\\b)') ?? 0;
  const minutes = numberBefore(text, 'min') ?? 0;
  return hours * MINUTES + minutes || null;
}

/** A recipe out of any text: the first line is its name, the rest by headers or by looks. */
export function parseRecipe(text: string): PastedRecipe {
  const [title = '', ...rest] = linesOf(text);
  const found: Record<'ingredients' | 'steps', string[]> = { ingredients: [], steps: [] };
  const about: string[] = [];
  let place: Place = 'top';
  for (const line of rest) {
    const header = headerOf(clean(line));
    if (header) place = header;
    if (header || (place === 'top' && isAbout(line))) about.push(line);
    else found[placeOf(line, place) as 'ingredients' | 'steps'].push(clean(line));
  }
  const top = about.join('\n');
  return {
    title: clean(title).slice(0, LONGEST_TITLE),
    minutes: minutesIn(top),
    servings: numberBefore(top, '(?:porcj|os[oó]b|osoby)'),
    ingredients: found.ingredients.join('\n'),
    steps: found.steps.join('\n'),
  };
}

/** "25 min, 2 porcje" is about the whole recipe. */
const isAbout = (line: string): boolean =>
  line.length <= LONGEST_INGREDIENT &&
  !/[.!]$/.test(line) &&
  /\d\s*(min|godz|porcj|os[oó]b)/i.test(line);
