import { createSessionStore, type KeyValueStore } from './createSessionStore';

function createMemoryStore() {
  const values = new Map<string, string>();
  const store: KeyValueStore = {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => void values.set(key, value),
    remove: (key) => void values.delete(key),
  };
  return { store, values };
}

function setUp() {
  const keychain = createMemoryStore();
  const files = createMemoryStore();
  const open = () => createSessionStore({ keychain: keychain.store, files: files.store });
  return { keychain, files, open };
}

const session = { userId: 'u', displayName: '', tokens: { access: 'a', refresh: 'r' } };

describe('the session store', () => {
  it.each([session, { ...session, tokens: null }])('gives back what it saved', (saved) => {
    const { open } = setUp();
    open().save(saved);
    expect(open().load()).toEqual(saved);
  });

  it('is empty at first', () => {
    expect(setUp().open().load()).toBeNull();
  });

  it('forgets a session after the app was reinstalled', () => {
    const { open, files } = setUp();
    open().save(session);
    files.values.clear();
    expect(open().load()).toBeNull();
  });

  it('clears everything, even when the Keychain does not cooperate', () => {
    const { open, keychain } = setUp();
    open().save(session);
    keychain.store.remove = () => {
      throw new Error('locked');
    };
    expect(() => open().clear()).toThrow('locked');
    expect(open().load()).toBeNull();
  });

  it.each(['{', 'null', '{}', '{"userId":"u","displayName":"","tokens":{"access":"a"}}'])(
    'treats %s as nobody signed in',
    (text) => {
      const { open, keychain } = setUp();
      open().save(session);
      keychain.values.set('forma.session', text);
      expect(open().load()).toBeNull();
    },
  );
});
