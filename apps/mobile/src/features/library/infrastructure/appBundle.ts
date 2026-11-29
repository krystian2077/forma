import type * as Bundled from '@/platform/content/bundled.json';

import type { Bundle } from '../application/ports';

/** Loaded only when it is needed, after the first frame. */
export function appBundle(): Bundle {
  const bundled = require('@/platform/content/bundled.json') as typeof Bundled;
  return { hash: bundled.hash, items: (kind) => bundled[kind] };
}
