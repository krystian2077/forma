const SECTIONS = ['time', 'volume', 'sets', 'records', 'week', 'badges', 'ready'] as const;
const TILES = ['time', 'volume', 'sets'] as const;

export type SectionId = (typeof SECTIONS)[number];
export type TileId = (typeof TILES)[number];

export interface Section {
  readonly id: SectionId;
  readonly isOn: boolean;
}

export type Layout = readonly Section[];

export type Block =
  | { readonly kind: 'tiles'; readonly tiles: readonly TileId[] }
  | { readonly kind: Exclude<SectionId, TileId> };

const OFF = '-';

const isSection = (text: string): text is SectionId =>
  (SECTIONS as readonly string[]).includes(text);
const isTile = (id: SectionId): id is TileId => (TILES as readonly string[]).includes(id);

/** "week,-time": the order, with a minus before what is off. Sections that came later are on. */
export function parseLayout(text: string): Layout {
  const found = new Map<SectionId, boolean>();
  for (const part of text.split(',')) {
    const isOn = !part.startsWith(OFF);
    const id = isOn ? part : part.slice(OFF.length);
    if (isSection(id) && !found.has(id)) found.set(id, isOn);
  }
  const known = [...found].map(([id, isOn]) => ({ id, isOn }));
  const later = SECTIONS.filter((id) => !found.has(id)).map((id) => ({ id, isOn: true }));
  return [...known, ...later];
}

export const storeLayout = (layout: Layout): string =>
  layout.map(({ id, isOn }) => (isOn ? id : OFF + id)).join(',');

export const toggle = (layout: Layout, id: SectionId): Layout =>
  layout.map((section) => (section.id === id ? { id, isOn: !section.isOn } : section));

export function move(layout: Layout, from: number, to: number): Layout {
  const moved = layout[from];
  if (!moved) return layout;
  const rest = layout.filter((section) => section !== moved);
  const place = Math.max(0, Math.min(rest.length, to));
  return [...rest.slice(0, place), moved, ...rest.slice(place)];
}

/** What to draw, in order. */
export function blocksOf(layout: Layout): readonly Block[] {
  const shown = layout.filter(({ isOn }) => isOn).map(({ id }) => id);
  const tiles = shown.filter(isTile);
  return shown.flatMap((id): Block[] => {
    if (!isTile(id)) return [{ kind: id }];
    return id === tiles[0] ? [{ kind: 'tiles', tiles }] : [];
  });
}
