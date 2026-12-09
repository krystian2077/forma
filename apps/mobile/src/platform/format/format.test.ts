import { Duration } from '@/core/domain/Duration';
import { LocalDate } from '@/core/domain/LocalDate';
import { Reps } from '@/core/domain/Reps';
import type { Result } from '@/core/domain/Result';
import { Weight } from '@/core/domain/Weight';

import {
  formatClock,
  formatDayMonth,
  formatDuration,
  formatLongDate,
  formatMonth,
  formatNumber,
  formatRange,
  formatStoredDayMonth,
  formatSets,
  formatShortDate,
  formatSince,
  formatWeight,
  setDateLanguage,
} from './format';

const unwrap = <T>(result: Result<T, string>): T => {
  if (!result.ok) throw new Error(result.error);
  return result.value;
};
const NBSP = ' ';
const MINUS = '−';

describe('formatNumber', () => {
  it.each([
    [0, '0'],
    [22.5, '22,5'],
    [61.25, '61,25'],
    [45, '45'],
    [1.005, '1,01'],
    [2.675, '2,68'],
    [-0.001, '0'],
    [-12.5, `${MINUS}12,5`],
    [999, '999'],
    [6840, `6${NBSP}840`],
    [1234567.5, `1${NBSP}234${NBSP}567,5`],
  ])('%p becomes %p', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });

  it('limits decimals on request', () => {
    expect(formatNumber(61.44, { maxDecimals: 1 })).toBe('61,4');
    expect(formatNumber(61.5, { maxDecimals: 0 })).toBe('62');
  });
});

describe('formatWeight', () => {
  const weight = unwrap(Weight.fromKilograms(22.5));

  it('uses kilograms by default', () => {
    expect(formatWeight(weight)).toBe(`22,5${NBSP}kg`);
  });

  it('converts to pounds only for display', () => {
    expect(formatWeight(weight, 'lb')).toBe(`49,6${NBSP}lb`);
  });
});

describe('formatSets and formatRange', () => {
  it('uses the multiplication sign', () => {
    expect(formatSets(3, unwrap(Reps.of(12)))).toBe(`3${NBSP}×${NBSP}12`);
  });

  it('uses an en dash for ranges and collapses equal ends', () => {
    expect(formatRange(8, 12)).toBe('8–12');
    expect(formatRange(8, 8)).toBe('8');
  });
});

describe('formatDuration', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [360, '6:00'],
    [1934, '32:14'],
    [3725, '1:02:05'],
  ])('%p seconds becomes %p', (seconds, expected) => {
    expect(formatDuration(unwrap(Duration.fromSeconds(seconds)))).toBe(expected);
  });
});

describe('formatLongDate', () => {
  it.each([
    ['2026-11-30', 'Poniedziałek, 30 listopada'],
    ['2026-03-01', 'Niedziela, 1 marca'],
    ['2026-05-06', 'Środa, 6 maja'],
  ])('%s becomes %p in Polish', (iso, expected) => {
    expect(formatLongDate(unwrap(LocalDate.parse(iso)))).toBe(expected);
  });
});

describe('the length of a workout', () => {
  it.each([
    [0, '0:00'],
    [59, '0:00'],
    [299, '0:04'],
    [3120, '0:52'],
    [6459, '1:47'],
    [36_000, '10:00'],
  ])('%i seconds are %s', (seconds, expected) => expect(formatClock(seconds)).toBe(expected));

  it('a day and a month', () => {
    const date = LocalDate.parse('2026-11-23');
    expect(date.ok && formatDayMonth(date.value)).toBe('23 listopada');
  });

  it('names the day and the month of a stored date', () => {
    expect(formatStoredDayMonth('2026-11-30')).toBe('30 listopada');
    expect(formatStoredDayMonth('2026-01-05')).toBe('5 stycznia');
  });
});

describe('dates in English', () => {
  afterEach(() => setDateLanguage('pl'));

  it('follow the order and the names of the language', () => {
    setDateLanguage('en');
    const date = unwrap(LocalDate.parse('2026-12-09'));
    expect(formatLongDate(date)).toBe('Wednesday, December 9');
    expect(formatDayMonth(date)).toBe('December 9');
    expect(formatStoredDayMonth('2026-11-23')).toBe('November 23');
    expect(formatShortDate('2026-10-05')).toBe('Oct\u00a05');
    expect(formatMonth({ year: 2026, month: 7 })).toBe('July 2026');
    expect(formatSince(new Date(2026, 6, 1).getTime())).toBe('July 2026');
  });

  it('fall back to Polish for a language without names', () => {
    setDateLanguage('de');
    expect(formatLongDate(unwrap(LocalDate.parse('2026-12-09')))).toBe('Środa, 9 grudnia');
  });
});
