import { err, ok, type Result } from './Result';

const MS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * A calendar day without a time or zone. Counted in UTC days internally, so a
 * daylight-saving change can never add or lose a day.
 */
export class LocalDate {
  private constructor(private readonly epochDay: number) {}

  static parse(text: string): Result<LocalDate, 'InvalidLocalDate'> {
    const match = ISO_DATE.exec(text);
    if (!match) return err('InvalidLocalDate');
    const date = LocalDate.fromParts(Number(match[1]), Number(match[2]), Number(match[3]));
    // Date.UTC rolls 30 February over to March; a changed text exposes it.
    return date.toString() === text ? ok(date) : err('InvalidLocalDate');
  }

  /** The day shown by the device calendar at that instant. */
  static fromInstant(instant: Date): LocalDate {
    return LocalDate.fromParts(instant.getFullYear(), instant.getMonth() + 1, instant.getDate());
  }

  private static fromParts(year: number, month: number, day: number): LocalDate {
    const utc = new Date(0);
    // setUTCFullYear, unlike Date.UTC, does not map years 0-99 to 1900-1999.
    utc.setUTCFullYear(year, month - 1, day);
    return new LocalDate(utc.getTime() / MS_PER_DAY);
  }

  get year(): number {
    return this.utc.getUTCFullYear();
  }

  get month(): number {
    return this.utc.getUTCMonth() + 1;
  }

  get day(): number {
    return this.utc.getUTCDate();
  }

  /** Monday is 1, Sunday is 7. */
  get isoWeekday(): IsoWeekday {
    return (this.utc.getUTCDay() || DAYS_PER_WEEK) as IsoWeekday;
  }

  plusDays(days: number): LocalDate {
    return new LocalDate(this.epochDay + days);
  }

  /** The same day of a later month, or its last day when it has no such day. */
  plusMonths(months: number): LocalDate {
    const month = this.year * MONTHS_PER_YEAR + this.utc.getUTCMonth() + months;
    const year = Math.floor(month / MONTHS_PER_YEAR);
    const inYear = (month % MONTHS_PER_YEAR) + 1;
    const last = LocalDate.fromParts(year, inYear + 1, 0).day;
    return LocalDate.fromParts(year, inYear, Math.min(this.day, last));
  }

  startOfWeek(): LocalDate {
    return this.plusDays(1 - this.isoWeekday);
  }

  daysUntil(other: LocalDate): number {
    return other.epochDay - this.epochDay;
  }

  isBefore(other: LocalDate): boolean {
    return this.epochDay < other.epochDay;
  }

  equals(other: LocalDate): boolean {
    return this.epochDay === other.epochDay;
  }

  toString(): string {
    return this.utc.toISOString().slice(0, 10);
  }

  private get utc(): Date {
    return new Date(this.epochDay * MS_PER_DAY);
  }
}
