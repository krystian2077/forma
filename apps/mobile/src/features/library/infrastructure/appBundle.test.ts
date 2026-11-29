import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { err } from '@/core/domain/Result';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { ContentUpdater } from '../application/ContentUpdater';
import { appBundle } from './appBundle';
import { createSqliteLibrary } from './sqliteContentStore';

describe('the copy in the app', () => {
  it('is the current content', () => {
    const root = path.resolve(__dirname, '../../../..');
    const file = path.join(root, 'src/platform/content/bundled.json');
    const committed = readFileSync(file, 'utf8');
    const packed = path.join(mkdtempSync(path.join(tmpdir(), 'forma-')), 'bundled.json');
    execFileSync(process.execPath, [path.join(root, 'scripts/pack-content.mjs'), packed]);
    // Run `pnpm --filter mobile content:pack` after changing content/.
    expect(readFileSync(packed, 'utf8') === committed.replaceAll('\r\n', '\n')).toBe(true);
  });

  it('has ids the server uses, all different', () => {
    const items = [...appBundle().items('exercises'), ...appBundle().items('programs')];
    expect(new Set(items.map(({ id }) => id)).size).toBe(items.length);
    // Python: uuid5(NAMESPACE, "exercise:lat_pulldown").
    const found = items.find((one) => one.data['base_key'] === 'lat_pulldown');
    expect(found?.id).toBe('44ee9a1e-31e6-5488-9fc3-95a81401c5c2');
  });

  it('fits into the library', async () => {
    const { local } = createLocalDatabase();
    const { store, exercises } = createSqliteLibrary(local);
    await new ContentUpdater({
      store,
      gateway: {
        versions: async () => err('Unavailable'),
        changesSince: async () => err('Unavailable'),
      },
      bundle: appBundle,
      breathe: async () => undefined,
      now: () => 0,
    }).run();
    expect(exercises.all().length).toBeGreaterThanOrEqual(160);
    const keys = new Set(exercises.all().map(({ key }) => key));
    for (const { substitutes } of exercises.all()) {
      expect(substitutes.every((key) => keys.has(key))).toBe(true);
    }
  });
});
