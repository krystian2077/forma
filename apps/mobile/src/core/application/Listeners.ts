/** Who wants to hear about something; each one may stop listening on its own. */
export class Listeners<Event = void> {
  private readonly all = new Set<(event: Event) => void>();

  readonly add = (listener: (event: Event) => void): (() => void) => {
    this.all.add(listener);
    return () => void this.all.delete(listener);
  };

  tell(event: Event): void {
    this.all.forEach((listener) => listener(event));
  }

  clear(): void {
    this.all.clear();
  }
}
