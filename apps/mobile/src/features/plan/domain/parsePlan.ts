import type { IsoWeekday } from '@/core/domain/LocalDate';

import { parseAmount, type Amount } from './parseAmount';

export interface ParsedExercise {
  /** As it was written, without the numbers. */
  readonly name: string;
  /** Null when the line said nothing about sets. */
  readonly amount: Amount | null;
  readonly grams: number | null;
}

export interface ParsedDay {
  /** Empty when the text gives the day no name. */
  readonly name: string;
  readonly weekdays: readonly IsoWeekday[];
  readonly exercises: readonly ParsedExercise[];
}

const WEEKDAYS: Readonly<Record<string, IsoWeekday>> = {
  pn: 1,
  pon: 1,
  poniedzialek: 1,
  poniedzialki: 1,
  wt: 2,
  wto: 2,
  wtorek: 2,
  wtorki: 2,
  sr: 3,
  sro: 3,
  sroda: 3,
  srody: 3,
  cz: 4,
  czw: 4,
  czwartek: 4,
  czwartki: 4,
  pt: 5,
  pia: 5,
  piatek: 5,
  piatki: 5,
  sb: 6,
  sob: 6,
  sobota: 6,
  soboty: 6,
  nd: 7,
  nie: 7,
  ndz: 7,
  niedz: 7,
  niedziela: 7,
  niedziele: 7,
  // A plan from an English-speaking coach or a translated app (docs/09 §7).
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
  sun: 7,
  sunday: 7,
};

const BULLET = /^\s*(?:[-•*–—▪·]\s*|\d{1,2}[.)]\s+)/;
/** "Dzień 1", "Trening A", "Day 2 - push" */
const NUMBERED = /^(?:dzie[nń]|trening|day|workout)\s+[a-z0-9]{1,2}(?=$|[\s:–—-])/i;
const JOINED = /^(?:\s+(?:i|and)\s+|[\s,/+&]+)+/i;
const AFTER_WEEKDAY = /^\s*[-–—:.,]?\s*/;

const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const tidy = (text: string): string => text.replace(/^[\s:–—-]+|[\s:–—,-]+$/g, '');

/** Days of the week at the beginning of a line: "Pn i czw – góra". */
function weekdaysOf(line: string): { weekdays: readonly IsoWeekday[]; rest: string } {
  const weekdays: IsoWeekday[] = [];
  let rest = line;
  for (;;) {
    const word = /^[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+\.?/.exec(rest)?.[0] ?? '';
    const weekday = WEEKDAYS[plain(word.replace('.', ''))];
    if (weekday === undefined) break;
    weekdays.push(weekday);
    rest = rest.slice(word.length);
    const joint = JOINED.exec(rest)?.[0] ?? '';
    const after = rest.slice(joint.length);
    const next = /^[a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+/.exec(after)?.[0] ?? '';
    if (WEEKDAYS[plain(next)] === undefined) break;
    rest = after;
  }
  return { weekdays, rest };
}

interface Header {
  readonly name: string;
  readonly weekdays: readonly IsoWeekday[];
}

/** Null for a line that does not begin a day. */
function headerOf(line: string): Header | null {
  const { weekdays, rest } = weekdaysOf(line);
  if (weekdays.length > 0) return { name: tidy(rest.replace(AFTER_WEEKDAY, '')), weekdays };
  if (NUMBERED.test(line)) return { name: tidy(line), weekdays: [] };
  if (line.endsWith(':') && !/\d/.test(line)) return { name: tidy(line), weekdays: [] };
  return null;
}

const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

function exerciseOf(line: string): ParsedExercise | null {
  const { name, amount, grams } = parseAmount(line);
  // A line without a letter is a date, a phone number or a rule.
  return /\p{L}{2}/u.test(name) ? { name: tidy(name), amount, grams } : null;
}

/** Any text in which somebody keeps a plan: notes, a chat, a spreadsheet (docs/09 §9). */
export function parsePlan(text: string): readonly ParsedDay[] {
  const days: { name: string; weekdays: readonly IsoWeekday[]; exercises: ParsedExercise[] }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(BULLET, '').trim();
    if (!line) continue;
    const exercise = exerciseOf(line);
    const header = exercise?.amount ? null : headerOf(line);
    if (header) days.push({ ...header, name: capitalized(header.name), exercises: [] });
    else if (exercise) {
      if (days.length === 0) days.push({ name: '', weekdays: [], exercises: [] });
      days.at(-1)?.exercises.push(exercise);
    }
  }
  return days.filter(({ exercises }) => exercises.length > 0);
}
