/** A number said aloud, or any other word around it. Words are kept without Polish letters. */
export type Item =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'word'; readonly word: string };

/** Lower case, no Polish letters, digits apart from letters, only decimal points between digits. */
export function tokensOf(text: string): readonly string[] {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/×/g, ' x ')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/[^a-z0-9.,]+/g, ' ')
    .replace(/(?<!\d)[.,]|[.,](?!\d)/g, ' ')
    .split(' ')
    .filter(Boolean);
}

const words = (entries: Readonly<Record<string, number>>) => new Map(Object.entries(entries));

const UNITS = words({
  jeden: 1, jedna: 1, jedno: 1, jednego: 1,
  dwa: 2, dwie: 2, dwoch: 2, dwu: 2,
  trzy: 3, trzech: 3,
  cztery: 4, czterech: 4,
  piec: 5, pieciu: 5,
  szesc: 6, szesciu: 6,
  siedem: 7, siedmiu: 7,
  osiem: 8, osmiu: 8,
  dziewiec: 9, dziewieciu: 9,
}); // prettier-ignore

const TEENS = words({
  dziesiec: 10, dziesieciu: 10,
  jedenascie: 11, jedenastu: 11,
  dwanascie: 12, dwunastu: 12,
  trzynascie: 13, trzynastu: 13,
  czternascie: 14, czternastu: 14,
  pietnascie: 15, pietnastu: 15,
  szesnascie: 16, szesnastu: 16,
  siedemnascie: 17, siedemnastu: 17,
  osiemnascie: 18, osiemnastu: 18,
  dziewietnascie: 19, dziewietnastu: 19,
}); // prettier-ignore

const TENS = words({
  dwadziescia: 20, dwudziestu: 20,
  trzydziesci: 30, trzydziestu: 30,
  czterdziesci: 40, czterdziestu: 40,
  piecdziesiat: 50, piecdziesieciu: 50,
  szescdziesiat: 60, szescdziesieciu: 60,
  siedemdziesiat: 70, siedemdziesieciu: 70,
  osiemdziesiat: 80, osiemdziesieciu: 80,
  dziewiecdziesiat: 90, dziewiecdziesieciu: 90,
}); // prettier-ignore

const HUNDREDS = words({
  sto: 100, stu: 100,
  dwiescie: 200, dwustu: 200,
  trzysta: 300, trzystu: 300,
  czterysta: 400, czterystu: 400,
  piecset: 500, pieciuset: 500,
  szescset: 600, siedemset: 700, osiemset: 800, dziewiecset: 900,
}); // prettier-ignore

const START = 4;

/**
 * Each part follows only larger ones: "sto dwadzieścia pięć", but "sześćdziesiąt dziesięć" is two
 * numbers, since a teen never follows tens.
 */
const PARTS: readonly {
  readonly words: ReadonlyMap<string, number>;
  readonly rank: number;
  /** The smallest rank it may come after. */
  readonly follows: number;
}[] = [
  { words: HUNDREDS, rank: 3, follows: START },
  { words: TENS, rank: 2, follows: 3 },
  { words: TEENS, rank: 0, follows: 3 },
  { words: UNITS, rank: 0, follows: 2 },
];

const DIGITS = /^\d+([.,]\d+)?$/;
const HALF = 0.5;
const QUARTER = 0.25;
const ONE_AND_HALF = 1.5;
const TEN = 10;

interface Read {
  readonly value: number;
  readonly next: number;
}

function wholeAt(tokens: readonly string[], start: number): Read | null {
  const first = tokens[start];
  if (first === undefined) return null;
  if (DIGITS.test(first)) return { value: Number(first.replace(',', '.')), next: start + 1 };
  if (first === 'zero') return { value: 0, next: start + 1 };
  if (first === 'poltora') return { value: ONE_AND_HALF, next: start + 1 };
  let value = 0;
  let rank = START;
  let index = start;
  for (;;) {
    const token = tokens[index] ?? '';
    const part = PARTS.find((one) => rank >= one.follows && one.words.has(token));
    if (!part) break;
    value += part.words.get(token) ?? 0;
    rank = part.rank;
    index += 1;
  }
  return index === start ? null : { value, next: index };
}

/** "przecinek zero pięć" is 0.05, "przecinek dwadzieścia pięć" 0.25. */
function decimalsAt(tokens: readonly string[], start: number): Read | null {
  const digit = tokens[start];
  if (digit !== undefined && /^\d+$/.test(digit)) {
    return { value: Number(`0.${digit}`), next: start + 1 };
  }
  let zeros = 0;
  while (tokens[start + zeros] === 'zero') zeros += 1;
  const read = wholeAt(tokens, start + zeros);
  if (!read || !Number.isInteger(read.value)) return null;
  const places = zeros + String(read.value).length;
  return { value: read.value / TEN ** places, next: read.next };
}

function fractionAt(tokens: readonly string[], start: number): Read | null {
  const [word, after] = [tokens[start], tokens[start + 1]];
  if (word === 'i' && after === 'pol') return { value: HALF, next: start + 2 };
  if (word === 'i' && after === 'cwierc') return { value: QUARTER, next: start + 2 };
  if (word === 'przecinek') return decimalsAt(tokens, start + 1);
  return null;
}

function numberAt(tokens: readonly string[], start: number): Read | null {
  const whole = wholeAt(tokens, start);
  if (!whole) return null;
  const fraction = Number.isInteger(whole.value) ? fractionAt(tokens, whole.next) : null;
  return fraction ? { value: whole.value + fraction.value, next: fraction.next } : whole;
}

/** The words of a sentence, with every number said in words or digits read as one item. */
export function readNumbers(tokens: readonly string[]): readonly Item[] {
  const items: Item[] = [];
  let index = 0;
  while (index < tokens.length) {
    const read = numberAt(tokens, index);
    if (read) {
      items.push({ kind: 'number', value: read.value });
      index = read.next;
    } else {
      items.push({ kind: 'word', word: tokens[index] ?? '' });
      index += 1;
    }
  }
  return items;
}
