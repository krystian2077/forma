import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import type { Database as Client, SqlJsStatic } from 'sql.js';

import type { OpenDatabase } from '@/platform/db/DatabaseHandle';
import { migrate } from '@/platform/db/migrate';

const STORED = 'forma-preview-database';

let engine: SqlJsStatic | null = null;

export async function prepareDatabase(): Promise<void> {
  engine = await initSqlJs();
}

const toText = (bytes: Uint8Array): string => {
  let text = '';
  for (let at = 0; at < bytes.length; at += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(text);
};

const toBytes = (text: string): Uint8Array =>
  Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

/** Kept until `?reset`, so that a reload is a killed app that starts again. */
export function openPreviewDatabase(): OpenDatabase & { readonly isNew: boolean } {
  if (!engine) throw new Error('The database engine has not started');
  const stored = sessionStorage.getItem(STORED);
  const client: Client = new engine.Database(stored ? toBytes(stored) : null);
  const db = drizzle(client);
  migrate(db, () => undefined);
  const keep = () => sessionStorage.setItem(STORED, toText(client.export()));
  window.addEventListener('pagehide', keep);
  const close = () => {
    window.removeEventListener('pagehide', keep);
    client.close();
  };
  return {
    db,
    isNew: stored === null,
    close,
    erase() {
      close();
      sessionStorage.removeItem(STORED);
    },
  };
}
