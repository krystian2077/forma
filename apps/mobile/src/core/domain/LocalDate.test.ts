import { LocalDate } from './LocalDate';

const date = (iso: string): LocalDate => {
  const result = LocalDate.parse(iso);
  if (!result.ok) throw new Error(result.error);
  return result.value;
};

describe('LocalDate', () => {
  it('round-trips the ISO form', () => {
    expect(date('2026-11-30').toString()).toBe('2026-11-30');
    expect(date('0099-01-01').toString()).toBe('0099-01-01');
  });

  it.each(['2026-02-29', '2026-13-01', '2026-00-10', '2026-1-1', 'today', '2026-11-30T10:00'])(
    'rejects %p',
    (text) => {
      expect(LocalDate.parse(text)).toEqual({ ok: false, error: 'InvalidLocalDate' });
    },
  );

  it('accepts a leap day in a leap year', () => {
    expect(date('2028-02-29').day).toBe(29);
  });

  it.each([
    ['2026-11-30', 1],
    ['2026-12-06', 7],
    ['2026-12-02', 3],
  ])('%s has ISO weekday %p', (iso, weekday) => {
    expect(date(iso).isoWeekday).toBe(weekday);
  });

  it.each([
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2026-03-28', 2, '2026-03-30'],
    ['2026-10-24', 2, '2026-10-26'],
  ])('%s plus %p days is %s, also across DST changes', (from, days, expected) => {
    expect(date(from).plusDays(days).toString()).toBe(expected);
  });

  it('starts the week on Monday', () => {
    expect(date('2026-12-06').startOfWeek().toString()).toBe('2026-11-30');
    expect(date('2026-11-30').startOfWeek().toString()).toBe('2026-11-30');
  });

  it('counts days between dates', () => {
    expect(date('2026-11-23').daysUntil(date('2026-11-30'))).toBe(7);
    expect(date('2026-11-30').daysUntil(date('2026-11-23'))).toBe(-7);
  });

  it.each([
    ['2026-11-30', 1, '2026-12-30'],
    ['2026-11-30', 3, '2027-02-28'],
    ['2028-01-31', 1, '2028-02-29'],
    ['2026-12-01', 1, '2027-01-01'],
    ['2026-01-15', -1, '2025-12-15'],
    ['2026-05-31', 12, '2027-05-31'],
  ])('%s and %i months is %s', (from, months, to) => {
    expect(date(from).plusMonths(months).toString()).toBe(to);
    expect(date(from).year).toBe(Number(from.slice(0, 4)));
  });

  it('compares and equals by value', () => {
    expect(date('2026-01-01').isBefore(date('2026-01-02'))).toBe(true);
    expect(date('2026-01-02').isBefore(date('2026-01-02'))).toBe(false);
    expect(date('2026-01-02').equals(date('2026-01-02'))).toBe(true);
    expect(date('2026-01-02').equals(date('2026-01-03'))).toBe(false);
  });

  it('is created from an instant in the local calendar of the device', () => {
    expect(LocalDate.fromInstant(new Date(2026, 10, 30, 23, 59)).toString()).toBe('2026-11-30');
    expect(LocalDate.fromInstant(new Date(2026, 10, 30, 0, 0)).toString()).toBe('2026-11-30');
  });
});
