import { readNumbers, tokensOf, type Item } from './polishNumbers';

/**
 * What a sentence said during a set means (docs/09 §8). Always shown to be confirmed: nothing is
 * saved from what was heard alone.
 */
export type Heard =
  | {
      readonly kind: 'set';
      readonly grams: number | null;
      readonly reps: number | null;
      /** A number nobody called kilograms or reps: what it is depends on the exercise. */
      readonly bare: number | null;
      readonly side: 'left' | 'right' | null;
      readonly isWarmup: boolean;
      /** Low when a number was guessed from the other one, or not named at all. */
      readonly confidence: 'high' | 'low';
    }
  | { readonly kind: 'repeat' }
  | { readonly kind: 'skip' }
  | { readonly kind: 'unclear' };

type Unit = 'kg' | 'reps';

const KG = new Set(['kg', 'kilo', 'kila', 'kilogram', 'kilograma', 'kilogramy', 'kilogramow']);
const REPS = new Set(['powtorzen', 'powtorzenia', 'powtorzenie', 'powt', 'razy']);
/** Between two numbers: the weight on the reps. */
const JOIN = new Set(['na', 'x', 'razy']);
const LEFT = new Set(['lewa', 'lewej', 'lewy', 'lewo']);
const RIGHT = new Set(['prawa', 'prawej', 'prawy', 'prawo']);
const WARM_UP = /^rozgrzewk/;
/** Numbers the keys cannot take, and a sign that a number was heard in a word we do not read. */
const TOO_LARGE = /^(tysi|milion)/;
const REPEAT = [/\btak samo\b/, /\bjak poprzednio\b/, /\bto samo\b/, /\bjak ostatnio\b/];
const SKIP = /\bpomin\b/;

const MAX_KILOGRAMS = 1000;
const MAX_REPS = 999;
const GRAMS_PER_KILOGRAM = 1000;
/** Two decimals of a kilogram, as on the keys. */
const GRAM_STEP = 10;

const UNCLEAR: Heard = { kind: 'unclear' };

const wordOf = (item: Item | undefined): string => (item?.kind === 'word' ? item.word : '');
const isModifier = (word: string) => LEFT.has(word) || RIGHT.has(word) || WARM_UP.test(word);

/** "na lewą", "na rozgrzewkę": this "na" joins no numbers. */
const withoutLooseNa = (items: readonly Item[]): readonly Item[] =>
  items.filter((item, index) => !(wordOf(item) === 'na' && isModifier(wordOf(items[index + 1]))));

function sideOf(words: readonly string[]): 'left' | 'right' | null | undefined {
  const isLeft = words.some((word) => LEFT.has(word));
  const isRight = words.some((word) => RIGHT.has(word));
  if (isLeft && isRight) return undefined;
  return isLeft ? 'left' : isRight ? 'right' : null;
}

interface Spoken {
  readonly value: number;
  readonly unit: Unit | null;
  /** "na", "x" or "razy" right before it. */
  readonly isJoined: boolean;
}

function unitAfter(items: readonly Item[], index: number): Unit | null {
  const word = wordOf(items[index + 1]);
  if (KG.has(word)) return 'kg';
  // "60 razy 10" joins two numbers; "12 razy" counts reps.
  const joinsNext = word === 'razy' && items[index + 2]?.kind === 'number';
  return REPS.has(word) && !joinsNext ? 'reps' : null;
}

function spokenNumbers(items: readonly Item[]): readonly Spoken[] {
  return items.flatMap((item, index) =>
    item.kind === 'number'
      ? [
          {
            value: item.value,
            unit: unitAfter(items, index),
            isJoined: JOIN.has(wordOf(items[index - 1])) || JOIN.has(wordOf(items[index - 2])),
          },
        ]
      : [],
  );
}

interface Values {
  readonly grams: number | null;
  readonly reps: number | null;
  readonly bare: number | null;
  readonly confidence: 'high' | 'low';
}

const gramsOf = (kilograms: number): number | null => {
  const grams = Math.round(kilograms * GRAMS_PER_KILOGRAM);
  const isExact = Math.abs(kilograms * GRAMS_PER_KILOGRAM - grams) < 1e-6;
  const fits = kilograms > 0 && kilograms < MAX_KILOGRAMS && grams % GRAM_STEP === 0;
  return isExact && fits ? grams : null;
};

const repsOf = (count: number): number | null =>
  Number.isInteger(count) && count > 0 && count <= MAX_REPS ? count : null;

function oneNumber({ value, unit, isJoined }: Spoken): Values | null {
  if (isJoined) return null;
  if (unit === 'kg') return { grams: gramsOf(value), reps: null, bare: null, confidence: 'high' };
  if (unit === 'reps') return { grams: null, reps: repsOf(value), bare: null, confidence: 'high' };
  return { grams: null, reps: null, bare: value, confidence: 'low' };
}

/** Two weights, two counts, or two numbers that nothing joins are not one set. */
function arePair(first: Spoken, second: Spoken): boolean {
  if (first.isJoined) return false;
  if (first.unit !== null && first.unit === second.unit) return false;
  return Boolean(first.unit || second.unit || second.isJoined);
}

function twoNumbers(first: Spoken, second: Spoken): Values | null {
  if (!arePair(first, second)) return null;
  const isWeightFirst = first.unit !== 'reps' && second.unit !== 'kg';
  const [weight, reps] = isWeightFirst ? [first, second] : [second, first];
  const isNamed = (first.unit !== null && second.unit !== null) || second.isJoined;
  return {
    grams: gramsOf(weight.value),
    reps: repsOf(reps.value),
    bare: null,
    confidence: isNamed ? 'high' : 'low',
  };
}

function valuesOf(numbers: readonly Spoken[]): Values | null {
  const [first, second] = numbers;
  if (!first || numbers.length > 2) return null;
  const values = second ? twoNumbers(first, second) : oneNumber(first);
  return values && !isLost(values, second !== undefined) ? values : null;
}

/** A number out of range is dropped, and with it the whole sentence. */
const isLost = ({ grams, reps, bare }: Values, isPair: boolean): boolean =>
  isPair ? grams === null || reps === null : grams === null && reps === null && bare === null;

function commandOf(text: string): Heard {
  if (REPEAT.some((pattern) => pattern.test(text))) return { kind: 'repeat' };
  return SKIP.test(text) ? { kind: 'skip' } : UNCLEAR;
}

/** "sześćdziesiąt na dziesięć" → 60 kg × 10; "tak samo"; "pomiń"; or not clear enough. */
export function parseSetUtterance(text: string): Heard {
  const tokens = tokensOf(text);
  if (tokens.some((token) => TOO_LARGE.test(token))) return UNCLEAR;
  const items = withoutLooseNa(readNumbers(tokens));
  const numbers = spokenNumbers(items);
  const command = commandOf(` ${tokens.join(' ')} `);
  if (numbers.length === 0) return command;
  if (command.kind !== 'unclear') return UNCLEAR;
  const side = sideOf(tokens);
  const values = valuesOf(numbers);
  if (side === undefined || !values) return UNCLEAR;
  return { kind: 'set', ...values, side, isWarmup: tokens.some((token) => WARM_UP.test(token)) };
}
