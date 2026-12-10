import type { Duration } from '@/core/domain/Duration';
import type { LocalDate } from '@/core/domain/LocalDate';
import type { Reps } from '@/core/domain/Reps';
import type { Weight } from '@/core/domain/Weight';

const NBSP = ' ';
const MINUS = '−';
const DECIMAL_COMMA = ',';
const DEFAULT_MAX_DECIMALS = 2;
const POUND_DECIMALS = 1;

/** Names are listed by hand: Hermes on iOS does not guarantee Polish genitive month names. */
const NAMES = {
  pl: {
    weekdays: ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'],
    // "9 grudnia": the genitive, as a date is said.
    monthsOfDay: [
      'stycznia',
      'lutego',
      'marca',
      'kwietnia',
      'maja',
      'czerwca',
      'lipca',
      'sierpnia',
      'września',
      'października',
      'listopada',
      'grudnia',
    ],
    months: [
      'Styczeń',
      'Luty',
      'Marzec',
      'Kwiecień',
      'Maj',
      'Czerwiec',
      'Lipiec',
      'Sierpień',
      'Wrzesień',
      'Październik',
      'Listopad',
      'Grudzień',
    ],
  },
  en: {
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    monthsOfDay: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
  },
} as const;

export type DateLanguage = keyof typeof NAMES;

let language: DateLanguage = 'pl';

/** Follows the language of the app (`platform/i18n`); Polish until told otherwise. */
export function setDateLanguage(next: string): void {
  language = next === 'en' ? 'en' : 'pl';
}

const monthOfDay = (month: number): string => NAMES[language].monthsOfDay[month - 1] ?? '';

/** "9 grudnia" or "December 9", the order of each language. */
const dayAndMonth = (day: number, month: string): string =>
  language === 'en' ? `${month} ${day}` : `${day} ${month}`;

export type WeightUnit = 'kg' | 'lb';

// Shifting the decimal exponent avoids 1.005 * 100 = 100.49999.
const roundTo = (value: number, decimals: number): number =>
  Number(`${Math.round(Number(`${value}e${decimals}`))}e-${decimals}`);

export function formatNumber(
  value: number,
  options: { readonly maxDecimals?: number } = {},
): string {
  const rounded = roundTo(Math.abs(value), options.maxDecimals ?? DEFAULT_MAX_DECIMALS);
  const [whole = '', fraction] = String(rounded).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, NBSP);
  const sign = value < 0 && rounded !== 0 ? MINUS : '';
  return sign + grouped + (fraction ? DECIMAL_COMMA + fraction : '');
}

export function formatWeight(weight: Weight, unit: WeightUnit = 'kg'): string {
  const text =
    unit === 'kg'
      ? formatNumber(weight.toKilograms())
      : formatNumber(weight.toPounds(), { maxDecimals: POUND_DECIMALS });
  return `${text}${NBSP}${unit}`;
}

export const formatSets = (sets: number, reps: Reps): string =>
  `${sets}${NBSP}×${NBSP}${reps.count}`;

export const formatRange = (from: number, to: number): string =>
  from === to ? formatNumber(from) : `${formatNumber(from)}–${formatNumber(to)}`;

export function formatDuration(duration: Duration): string {
  const { hours, minutes, seconds } = duration.toParts();
  const padded = (part: number): string => String(part).padStart(2, '0');
  return hours > 0
    ? `${hours}:${padded(minutes)}:${padded(seconds)}`
    : `${minutes}:${padded(seconds)}`;
}

/** "Środa, 9 grudnia" or "Wednesday, December 9". */
export function formatLongDate(date: LocalDate): string {
  const weekday = NAMES[language].weekdays[date.isoWeekday - 1] ?? '';
  return `${weekday}, ${dayAndMonth(date.day, monthOfDay(date.month))}`;
}

/** "23 listopada" or "November 23" */
export const formatDayMonth = (date: LocalDate): string =>
  dayAndMonth(date.day, monthOfDay(date.month));

/** "23 listopada", from a date as it is stored. */
export function formatStoredDayMonth(date: string): string {
  const [, month = 1, day = 1] = date.split('-').map(Number);
  return dayAndMonth(day, monthOfDay(month));
}

/** "Listopad 2026" or "November 2026" */
export const formatMonth = ({ year, month }: { year: number; month: number }): string =>
  `${NAMES[language].months[month - 1] ?? ''} ${year}`;

/** "5 paź" or "Oct 5", from a date as it is stored. */
export function formatShortDate(date: string): string {
  const [, month = 1, day = 1] = date.split('-').map(Number);
  const short = monthOfDay(month).slice(0, 3);
  return language === 'en' ? `${short}${NBSP}${day}` : `${day}${NBSP}${short}`;
}

/** The hour on the clock of the phone: "17:05". */
export function formatTime(at: number): string {
  const date = new Date(at);
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** "lipca 2026" or "July 2026" */
export function formatSince(at: number): string {
  const date = new Date(at);
  return `${monthOfDay(date.getMonth() + 1)} ${date.getFullYear()}`;
}

/** Hours and minutes of a whole workout: "1:47". */
export function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** "0:45", "20:00": minutes and seconds. */
export const formatClockShort = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
