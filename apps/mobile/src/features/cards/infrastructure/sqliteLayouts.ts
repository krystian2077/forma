import { and, eq, isNull } from 'drizzle-orm';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { screenLayouts } from '@/platform/db/schema/account';
import { naturalId } from '@/platform/ids/ids';

import type { LayoutRepository } from '../application/LayoutStore';
import type { PlacedCard } from '../domain/layout';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly userId: string;
  readonly now: () => number;
}

type Stored = (typeof screenLayouts.$inferSelect)['cards'];

const toCards = (stored: Stored): readonly PlacedCard[] =>
  stored.map(({ type, size, config }) => ({
    type,
    size: size === 'small' ? 'small' : 'large',
    config,
  }));

export function createSqliteLayouts({ local, userId, now }: Dependencies): LayoutRepository {
  const find = (id: string) =>
    local.db.select().from(screenLayouts).where(eq(screenLayouts.id, id)).get();
  return {
    read(screen) {
      const isIt = and(eq(screenLayouts.screen, screen), isNull(screenLayouts.deleted_at));
      const row = local.db.select().from(screenLayouts).where(isIt).get();
      return row ? toCards(row.cards) : null;
    },
    write(screen, cards) {
      const id = naturalId(userId, 'screen_layouts', screen);
      local.save('screen_layouts', id, {
        created_at: find(id)?.created_at ?? now(),
        screen,
        cards: cards.map(({ type, size, config }) => ({
          type,
          size,
          config: config as Stored[number]['config'],
        })),
      });
    },
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('screen_layouts')) listener();
      }),
  };
}
