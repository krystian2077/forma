export interface Amount {
  readonly sets: number;
  readonly reps: readonly [number, number] | null;
  readonly durationS: number | null;
}

export interface ParsedAmount {
  readonly name: string;
  readonly amount: Amount | null;
  readonly grams: number | null;
}

const MOST_SETS = 20;
const MOST_REPS = 100;
const LONGEST_S = 3600;
const HEAVIEST_KG = 999.75;
const GRAMS = 1000;
const MINUTE = 60;

const REPS = '(\\d{1,3})(?:\\s*[-–—]\\s*(\\d{1,3})(?![.,]?\\d|\\s*kg))?';
const UNIT = '\\s*(s|sek|sekund[ay]?|min|minut[ay]?)?(?![a-ząćęłńóśźż])\\.?';
/** "3x10", "3 × 8–12", "3*30s" */
const CROSS = new RegExp(`(\\d{1,2})\\s*[x×*]\\s*${REPS}${UNIT}`, 'i');
/** "3 serie po 10", "4 serie 8-12 powtórzeń" */
const WORDS = new RegExp(`(\\d{1,2})\\s*seri[ieę]\\s*(?:po|x|×|:|-)?\\s*${REPS}${UNIT}`, 'i');
/** "10,10,8", "12/10/8": as many sets as numbers. */
const LIST = /(?<![\d.,])(\d{1,3}(?:\s*[,/]\s*\d{1,3}){1,9})(?![\d.,]*\s*kg)(?!\d)/;
const REPS_WORD = /^\s*(?:powt(?:\.|órzenia|órzeń|orzenia|orzen)?|reps?)(?![a-ząćęłńóśźż])\.?/i;
const WEIGHT_AFTER =
  /^\s*(?:[-–—,;@(]|po|z|x|×)?\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:kg|kilo\w*)?\)?/i;
const WEIGHT_IN_NAME = /[\s@(](\d{1,3}(?:[.,]\d{1,2})?)\s*kg\)?/i;

const within = (value: number, most: number): number => Math.min(most, Math.max(1, value));

const gramsOf = (text: string | undefined): number | null => {
  const kg = Number((text ?? '').replace(',', '.'));
  return kg > 0 && kg <= HEAVIEST_KG ? Math.round(kg * GRAMS) : null;
};

interface Found {
  readonly start: number;
  readonly end: number;
  readonly amount: Amount;
}

function amountOf(sets: number, reps: readonly [number, number], unit: string): Amount {
  const seconds = /^min/i.test(unit) ? MINUTE : unit ? 1 : 0;
  if (seconds > 0) {
    const durationS = within(reps[0] * seconds, LONGEST_S);
    return { sets: within(sets, MOST_SETS), reps: null, durationS };
  }
  const [a, b] = [within(reps[0], MOST_REPS), within(reps[1], MOST_REPS)];
  return {
    sets: within(sets, MOST_SETS),
    reps: [Math.min(a, b), Math.max(a, b)],
    durationS: null,
  };
}

function find(line: string): Found | null {
  const match = CROSS.exec(line) ?? WORDS.exec(line);
  if (match) {
    const [whole, sets, from, to = from, unit = ''] = match;
    const amount = amountOf(Number(sets), [Number(from), Number(to)], unit);
    return { start: match.index, end: match.index + whole.length, amount };
  }
  const list = LIST.exec(line);
  if (!list?.[1]) return null;
  const reps = list[1].split(/[,/]/).map(Number);
  const amount = amountOf(reps.length, [Math.min(...reps), Math.max(...reps)], '');
  return { start: list.index, end: list.index + list[0].length, amount };
}

/** What stands before the numbers is a name; after them there may be a weight. */
export function parseAmount(line: string): ParsedAmount {
  const found = find(line);
  if (!found) {
    const weight = WEIGHT_IN_NAME.exec(line);
    return {
      name: weight ? line.replace(weight[0], '') : line,
      amount: null,
      grams: gramsOf(weight?.[1]),
    };
  }
  const before = line.slice(0, found.start);
  const after = line.slice(found.end).replace(REPS_WORD, '');
  const inName = WEIGHT_IN_NAME.exec(before);
  return {
    name: inName ? before.replace(inName[0], '') : before,
    amount: found.amount,
    grams: gramsOf(WEIGHT_AFTER.exec(after)?.[1]) ?? gramsOf(inName?.[1]),
  };
}
