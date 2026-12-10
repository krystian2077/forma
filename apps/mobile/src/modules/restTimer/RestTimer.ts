export interface RestView {
  readonly total: number;
  readonly endsAt: number;
  /** Covers the screen. It begins folded: nothing may cover the keypad unasked. */
  readonly isOpen: boolean;
}

interface RestTimerDependencies {
  /** Milliseconds. */
  readonly now: () => number;
  readonly after: (milliseconds: number, work: () => void) => () => void;
  readonly onEnd: () => void;
}

const SECOND = 1000;

/** Keeps the moment of the end, not a counter: a sleeping app does not count. */
export class RestTimer {
  private current: RestView | null = null;
  private cancel: () => void = () => undefined;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: RestTimerDependencies) {}

  readonly view = (): RestView | null => this.current;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** Seconds, rounded up: "0:01" until it is really over. */
  remaining(): number {
    if (!this.current) return 0;
    return Math.max(0, Math.ceil((this.current.endsAt - this.deps.now()) / SECOND));
  }

  /** Milliseconds to the end, for what moves continuously. */
  msLeft(): number {
    return this.current ? Math.max(0, this.current.endsAt - this.deps.now()) : 0;
  }

  start(seconds: number): void {
    if (seconds <= 0) return;
    this.run({ total: seconds, endsAt: this.deps.now() + seconds * SECOND, isOpen: false });
  }

  extend(seconds: number): void {
    if (!this.current) return;
    const { total, endsAt, isOpen } = this.current;
    this.run({ total: total + seconds, endsAt: endsAt + seconds * SECOND, isOpen });
  }

  skip(): void {
    this.cancel();
    this.change(null);
  }

  setOpen(isOpen: boolean): void {
    if (this.current) this.change({ ...this.current, isOpen });
  }

  private run(view: RestView): void {
    this.cancel();
    this.cancel = this.deps.after(view.endsAt - this.deps.now(), () => this.finish());
    this.change(view);
  }

  private finish(): void {
    this.change(null);
    this.deps.onEnd();
  }

  private change(view: RestView | null): void {
    this.current = view;
    this.listeners.forEach((listener) => listener());
  }
}
