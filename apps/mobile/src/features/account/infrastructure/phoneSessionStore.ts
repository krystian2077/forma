import { AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY, getItem, setItem } from 'expo-secure-store';
import { Storage } from 'expo-sqlite/kv-store';

import type { SessionStore } from '../application/ports';
import { createSessionStore, type KeyValueStore } from './createSessionStore';

// Readable in the background after the first unlock, never copied to another device.
const options = { keychainAccessible: AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

const keychain: KeyValueStore = {
  get: (key) => getItem(key, options),
  set: (key, value) => setItem(key, value, options),
  // Overwritten, not deleted: deleting is asynchronous and could take a newer session with it.
  remove: (key) => setItem(key, '{}', options),
};

const files: KeyValueStore = {
  get: (key) => Storage.getItemSync(key),
  set: (key, value) => Storage.setItemSync(key, value),
  remove: (key) => void Storage.removeItemSync(key),
};

export const createPhoneSessionStore = (): SessionStore => createSessionStore({ keychain, files });
