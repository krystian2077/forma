export type CardScreen = 'home' | 'history' | 'plan';
export type CardSize = 'small' | 'large';

/** A card in its place. The list keeps the order of the screen. */
export interface PlacedCard {
  readonly type: string;
  readonly size: CardSize;
  readonly config: Readonly<Record<string, unknown>>;
}

/** More would hide the screen the cards are added to (docs/06 §4). */
export const MOST_CARDS = 4;

const card = (type: string, size: CardSize): PlacedCard => ({ type, size, config: {} });

/** What a screen looks like until somebody changes it. */
export const DEFAULT_LAYOUTS: Readonly<Record<CardScreen, readonly PlacedCard[]>> = {
  home: [card('thisWeek', 'large'), card('plan', 'large')],
  history: [card('pinned', 'large')],
  plan: [card('nextWorkout', 'large'), card('planBalance', 'large')],
};

/** Each type at most once; a list from elsewhere may hold anything. */
export function withoutTwins(cards: readonly PlacedCard[]): readonly PlacedCard[] {
  const seen = new Set<string>();
  return cards.filter(({ type }) => {
    const isNew = !seen.has(type);
    seen.add(type);
    return isNew;
  });
}

export const add = (
  cards: readonly PlacedCard[],
  type: string,
  size: CardSize,
): readonly PlacedCard[] =>
  cards.some((one) => one.type === type) ? cards : [...cards, card(type, size)];

export const remove = (cards: readonly PlacedCard[], type: string): readonly PlacedCard[] =>
  cards.filter((one) => one.type !== type);

const change = (
  cards: readonly PlacedCard[],
  type: string,
  by: Partial<PlacedCard>,
): readonly PlacedCard[] => cards.map((one) => (one.type === type ? { ...one, ...by } : one));

export const resize = (cards: readonly PlacedCard[], type: string, size: CardSize) =>
  change(cards, type, { size });

export const configure = (
  cards: readonly PlacedCard[],
  type: string,
  config: PlacedCard['config'],
) => change(cards, type, { config });

/**
 * One card takes the place of another. Between them there may be cards that are not shown: of a
 * module that is off, or of a newer version of the app.
 */
export function move(
  cards: readonly PlacedCard[],
  type: string,
  onto: string,
): readonly PlacedCard[] {
  const from = cards.findIndex((one) => one.type === type);
  const to = cards.findIndex((one) => one.type === onto);
  const moved = cards[from];
  if (!moved || to < 0) return cards;
  const rest = cards.filter((_, index) => index !== from);
  return [...rest.slice(0, to), moved, ...rest.slice(to)];
}
