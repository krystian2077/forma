import { triggersOf, type Reminder, type Trigger } from '../domain/schedule';

export interface ReminderRepository {
  all(): readonly Reminder[];
  add(reminder: Omit<Reminder, 'id' | 'isEnabled'>): void;
  setEnabled(id: string, isEnabled: boolean): void;
  remove(id: string): void;
  /** Also what came from another phone. */
  subscribe(listener: () => void): () => void;
}

/** The notifications of the phone. */
export interface Notifier {
  isAllowed(): Promise<boolean>;
  /** The question of the system; asked only once, afterwards the answer is remembered by it. */
  ask(): Promise<boolean>;
  /** Everything there was before is forgotten. */
  replace(triggers: readonly Trigger[]): Promise<void>;
  /** Also what is in no schedule. */
  clear(): Promise<void>;
}

interface ReminderDependencies {
  readonly repository: ReminderRepository;
  /** What else rings, for example supplements. */
  readonly others?: () => readonly Reminder[];
  readonly notifier: Notifier;
  readonly onCrash: (error: unknown) => void;
}

/** Only what the person asked for rings, and only on phones where they allowed it. */
export class ReminderStore {
  private cached: readonly Reminder[] | null = null;
  private last: Promise<void> = Promise.resolve();
  private isClosed = false;
  private readonly listeners = new Set<() => void>();
  private readonly stop: () => void;

  constructor(private readonly deps: ReminderDependencies) {
    this.stop = deps.repository.subscribe(() => {
      this.cached = null;
      this.schedule();
      this.listeners.forEach((listener) => listener());
    });
  }

  readonly all = (): readonly Reminder[] => {
    this.cached ??= this.deps.repository.all();
    return this.cached;
  };

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  readonly isAllowed = (): Promise<boolean> => this.deps.notifier.isAllowed();

  /** Asks the system for a permission, the first time there is something to ask for. */
  async add(reminder: Omit<Reminder, 'id' | 'isEnabled'>): Promise<boolean> {
    this.deps.repository.add({ ...reminder, title: reminder.title.trim() });
    const isAllowed = await this.deps.notifier.ask();
    if (isAllowed) this.schedule();
    return isAllowed;
  }

  setEnabled(id: string, isEnabled: boolean): void {
    this.deps.repository.setEnabled(id, isEnabled);
  }

  /** For those who ring along: asks for a permission, and rings from then on. */
  async request(): Promise<boolean> {
    const isAllowed = await this.deps.notifier.ask();
    if (isAllowed) this.schedule();
    return isAllowed;
  }

  /** Something that rings along changed. */
  readonly refresh = (): void => this.schedule();

  remove(id: string): void {
    this.deps.repository.remove(id);
  }

  /** After the first frame: another phone may have changed something in the meantime. */
  start(): void {
    this.schedule();
  }

  /** Somebody signed out: what was theirs must not ring for the next person. */
  close(): void {
    this.isClosed = true;
    this.stop();
    this.listeners.clear();
    this.last = this.last.then(() => this.deps.notifier.clear()).catch(this.deps.onCrash);
  }

  private schedule(): void {
    if (this.isClosed) return;
    const others = this.deps.others?.() ?? [];
    this.queue(triggersOf([...this.all(), ...others]));
  }

  /** One after another: two replacements at the same time would leave both. */
  private queue(triggers: readonly Trigger[]): void {
    const { notifier, onCrash } = this.deps;
    this.last = this.last
      .then(async () => {
        if (triggers.length === 0 || (await notifier.isAllowed())) await notifier.replace(triggers);
      })
      .catch(onCrash);
  }
}
