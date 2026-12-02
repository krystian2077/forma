import { weighInDays } from '../domain/weighIn';
import type { BodyWeight } from './BodyWeight';

export interface Alarms {
  ringOnce(alarm: { name: string; title: string; body: string; at: Date }): Promise<void>;
  silence(name: string): Promise<void>;
}

interface Dependencies {
  readonly weights: Pick<BodyWeight, 'all' | 'subscribe'>;
  /** "07:30", or "" when nobody asked. */
  readonly at: () => string;
  readonly alarms: Alarms;
  readonly now: () => Date;
  readonly title: () => string;
  readonly onCrash: (error: unknown) => void;
}

const DAYS = 7;
const name = (date: string) => `weight:${date}`;

/** The day as the person sees it, also in the evening of a far time zone. */
const localDate = (at: Date) =>
  `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;

/**
 * The morning weight, for those who asked for it: a week ahead, renewed whenever the app is open or a
 * weight is saved, so the day already weighed stays quiet (docs/22 §7).
 */
export class WeighInAlarm {
  private last: Promise<void> = Promise.resolve();
  private stop: () => void = () => undefined;

  constructor(private readonly deps: Dependencies) {}

  start(): void {
    this.stop = this.deps.weights.subscribe(this.refresh);
    this.refresh();
  }

  close(): void {
    this.stop();
    this.queue(() => this.silenceWeek());
  }

  readonly refresh = (): void => this.queue(() => this.schedule());

  private queue(work: () => Promise<void>): void {
    this.last = this.last.then(work).catch(this.deps.onCrash);
  }

  private async silenceWeek(): Promise<void> {
    const today = localDate(this.deps.now());
    for (const date of weighInDays(today, () => false, DAYS))
      await this.deps.alarms.silence(name(date));
  }

  private async schedule(): Promise<void> {
    const { at, alarms, now, weights, title } = this.deps;
    await this.silenceWeek();
    const time = at();
    if (!time) return;
    const weighed = new Set(weights.all().map(({ date }) => date));
    const [hours = 0, minutes = 0] = time.split(':').map(Number);
    for (const date of weighInDays(localDate(now()), (one) => weighed.has(one), DAYS)) {
      const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
      const moment = new Date(year, month - 1, day, hours, minutes);
      if (moment > now())
        await alarms.ringOnce({ name: name(date), title: title(), body: '', at: moment });
    }
  }
}
