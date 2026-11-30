import type { IsoWeekday } from '@/core/domain/LocalDate';

export interface Reminder {
  readonly id: string;
  readonly title: string;
  /** "08:00", on the clock of the phone. */
  readonly time: string;
  readonly weekdays: readonly IsoWeekday[];
  readonly isEnabled: boolean;
}

/** One notification that comes back every week. */
export interface Trigger {
  readonly id: string;
  readonly title: string;
  readonly weekday: IsoWeekday;
  readonly hour: number;
  readonly minute: number;
}

/** iOS keeps 64 and silently drops the rest. */
export const MOST_TRIGGERS = 60;

const TIME = /^([01]\d|2[0-3]):([0-5]\d)/;

export function timeOf(time: string): { readonly hour: number; readonly minute: number } | null {
  const match = TIME.exec(time);
  return match ? { hour: Number(match[1]), minute: Number(match[2]) } : null;
}

const pad = (value: number): string => String(value).padStart(2, '0');

export const toTime = (date: Date): string => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** Whole reminders only: one that rings on some of its days would be worse than none. */
export function triggersOf(reminders: readonly Reminder[]): readonly Trigger[] {
  const triggers: Trigger[] = [];
  for (const { id, title, time, weekdays, isEnabled } of reminders) {
    const at = timeOf(time);
    const days = [...new Set(weekdays)];
    if (!isEnabled || !at || triggers.length + days.length > MOST_TRIGGERS) continue;
    triggers.push(...days.map((weekday) => ({ id: `${id}:${weekday}`, title, weekday, ...at })));
  }
  return triggers;
}

/** There has to be something to say and a day to say it on. */
export const canAdd = ({ title, weekdays }: Pick<Reminder, 'title' | 'weekdays'>): boolean =>
  title.trim() !== '' && weekdays.length > 0;
