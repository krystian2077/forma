import {
  add,
  configure,
  DEFAULT_LAYOUTS,
  move,
  remove,
  resize,
  withoutTwins,
  type CardScreen,
  type CardSize,
  type PlacedCard,
} from '../domain/layout';

type Cards = readonly PlacedCard[];

export interface LayoutRepository {
  /** Null until somebody changes the screen. */
  read(screen: CardScreen): Cards | null;
  write(screen: CardScreen, cards: Cards): void;
  subscribe(listener: () => void): () => void;
}

/** Which cards stand on which screen. Every change counts at once. */
export class LayoutStore {
  private readonly cached = new Map<CardScreen, Cards>();

  constructor(private readonly repository: LayoutRepository) {
    repository.subscribe(() => this.cached.clear());
  }

  readonly subscribe = (listener: () => void): (() => void) => this.repository.subscribe(listener);

  readonly cards = (screen: CardScreen): Cards => {
    const known = this.cached.get(screen);
    if (known) return known;
    const read = withoutTwins(this.repository.read(screen) ?? DEFAULT_LAYOUTS[screen]);
    this.cached.set(screen, read);
    return read;
  };

  add(screen: CardScreen, type: string, size: CardSize): void {
    this.change(screen, (cards) => add(cards, type, size));
  }

  remove(screen: CardScreen, type: string): void {
    this.change(screen, (cards) => remove(cards, type));
  }

  resize(screen: CardScreen, type: string, size: CardSize): void {
    this.change(screen, (cards) => resize(cards, type, size));
  }

  configure(screen: CardScreen, type: string, config: PlacedCard['config']): void {
    this.change(screen, (cards) => configure(cards, type, config));
  }

  move(screen: CardScreen, type: string, onto: string): void {
    this.change(screen, (cards) => move(cards, type, onto));
  }

  restore(screen: CardScreen): void {
    this.change(screen, () => DEFAULT_LAYOUTS[screen]);
  }

  private change(screen: CardScreen, by: (cards: Cards) => Cards): void {
    this.repository.write(screen, by(this.cards(screen)));
  }
}
