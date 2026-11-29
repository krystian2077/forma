import type { SessionStore, StoredSession } from '../application/ports';

/** The part of a key-value store used here, so that tests need no Keychain. */
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

interface Stores {
  /** May outlive the app: iOS keeps Keychain items after removal. */
  readonly keychain: KeyValueStore;
  /** Removed together with the app. */
  readonly files: KeyValueStore;
}

const SESSION = 'forma.session';
const INSTALLED = 'forma.installed';

const isText = (value: unknown): value is string => typeof value === 'string';

function isSession(value: unknown): value is StoredSession {
  if (typeof value !== 'object' || value === null) return false;
  const { userId, displayName, tokens } = value as Partial<StoredSession>;
  const hasTokens = tokens === null || (isText(tokens?.access) && isText(tokens.refresh));
  return isText(userId) && isText(displayName) && hasTokens;
}

function parse(text: string): StoredSession | null {
  try {
    const value: unknown = JSON.parse(text);
    return isSession(value) ? value : null;
  } catch {
    return null;
  }
}

/** A session counts only together with the marker: after reinstalling nobody is signed in. */
export const createSessionStore = ({ keychain, files }: Stores): SessionStore => ({
  load() {
    if (!files.get(INSTALLED)) return null;
    const text = keychain.get(SESSION);
    return text ? parse(text) : null;
  },
  save(session) {
    keychain.set(SESSION, JSON.stringify(session));
    files.set(INSTALLED, '1');
  },
  clear() {
    // The marker goes first: without it even a stuck Keychain item means nothing.
    files.remove(INSTALLED);
    keychain.remove(SESSION);
  },
});
