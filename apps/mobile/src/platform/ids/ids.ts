import { getRandomBytes } from 'expo-crypto';
import { v5, v7 } from 'uuid';

import type { IdGenerator } from '@/core/application/IdGenerator';

const RANDOM_BYTES = 16;

/** Sortable by time. The random bytes are given explicitly: Hermes has no global `crypto`. */
export const uuidGenerator: IdGenerator = {
  next: () => v7({ random: getRandomBytes(RANDOM_BYTES) }),
};

type NaturalTable = 'settings' | 'screen_layouts' | 'user_exercise_prefs' | 'badges';

/** A record with a natural key has the same id on every device (docs/design/001). */
export const naturalId = (userId: string, table: NaturalTable, key: string): string =>
  v5(`${table}:${key}`, userId);
