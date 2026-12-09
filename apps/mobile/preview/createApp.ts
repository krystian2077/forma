/* eslint-disable no-console -- the console is the only voice of the preview */
import { openAccountScope } from '@/composition/AccountScope';
import { ActiveAccount } from '@/composition/ActiveAccount';
import { VoiceEntry } from '@/features/voice';
import { createScriptedSpeech } from '@/features/voice/testing/scriptedSpeech';
import type { App } from '@/composition/createApp';
import type { Haptics } from '@/core/application/Haptics';
import { AuthSession, createApiAccountGateway, type StoredSession } from '@/features/account';
import { createMemorySettingsRepository, SettingsStore } from '@/features/settings';
import { uuidGenerator } from '@/platform/ids/ids';
import { imagePicker } from '@/platform/photos/pickPhoto';
import { phoneTimers } from '@/platform/timers/phoneTimers';
import { createApi } from '@forma/api';

import { openPreviewDatabase } from './database';
import { driver } from './driver';
import { seedHistory, seedPlan, seedProfile } from './seed';
import { createPreviewSharing } from './sharing';

export type { App };

const USER = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
const SIGNED_OUT = 'forma-preview-signed-out';

const ask = new URLSearchParams(window.location.search);

function rememberAsked(key: string): string | null {
  const asked = ask.get(key);
  if (asked !== null) sessionStorage.setItem(`forma-preview-${key}`, asked);
  return sessionStorage.getItem(`forma-preview-${key}`);
}

if (ask.has('reset')) sessionStorage.clear();

// ?motion=full moves things; without it screens are still, which suits screenshots.
// ?now=2026-11-30T17:00 moves the clock, ?weeks=6 gives a past, ?plan=no takes the plan away.
const askedNow = rememberAsked('now');
const weeks = Number(rememberAsked('weeks') ?? 0);
const hasPlan = rememberAsked('plan') !== 'no';
const motion = rememberAsked('motion');
// ?start asks somebody new the first questions.
const isNew = rememberAsked('start') !== null;
const offset = askedNow ? new Date(askedNow).getTime() - Date.now() : 0;
const clock = { now: () => new Date(Date.now() + offset) };

/** What the phone would let one feel can at least be read. */
const felt = (event: string) => (): void => {
  console.info(`haptics: ${event}`);
};

const haptics: Haptics = {
  press: felt('press'),
  selection: felt('selection'),
  setSaved: felt('setSaved'),
  record: felt('record'),
  restEnd: felt('restEnd'),
  workoutEnd: felt('workoutEnd'),
  success: felt('success'),
  timerEnd: felt('timerEnd'),
  error: felt('error'),
};

const offline = () => Promise.reject(new TypeError('The preview never talks to a server'));

/** The composition root of the preview: no server, no Apple, no account of a real person. */
export function createApp(): App {
  const gateway = createApiAccountGateway(
    createApi({ baseUrl: 'http://preview.invalid', accessToken: () => undefined, fetch: offline }),
  );
  let stored: StoredSession | null = sessionStorage.getItem(SIGNED_OUT)
    ? null
    : { userId: USER, displayName: 'Ada', tokens: null };
  const session = new AuthSession(
    {
      load: () => stored,
      save: (next) => {
        stored = next;
        sessionStorage.removeItem(SIGNED_OUT);
      },
      clear: () => {
        stored = null;
        sessionStorage.setItem(SIGNED_OUT, 'yes');
      },
    },
    gateway,
  );
  const active: ActiveAccount = new ActiveAccount(session, (userId) => {
    const database = openPreviewDatabase();
    const scope = openAccountScope(userId, {
      session,
      baseUrl: 'http://preview.invalid',
      clock,
      ids: uuidGenerator,
      open: () => database,
      send: createPreviewSharing(offline),
      timers: phoneTimers,
      notifier: {
        isAllowed: () => Promise.resolve(true),
        ask: () => Promise.resolve(true),
        clear: async () => console.info('reminders', 0),
        ringOnce: async ({ name }) => console.info('alarm', name),
        silence: async () => undefined,
        replace: async (triggers) => console.info('reminders', triggers.length),
      },
      // The browser has no files of the app: a picked photo stays where the picker put it.
      photos: {
        files: () => ({
          keep: (temporary) => Promise.resolve(temporary),
          uriOf: (file) => file,
          remove: () => undefined,
          removeAll: () => undefined,
        }),
        picker: imagePicker,
      },
      watch: () => () => undefined,
      onCrash: (error) => console.error(error),
    });
    scope.settings.set('motion.animations', motion === 'full' ? 'full' : 'none');
    if (database.isNew) seedProfile(scope.local, isNew ? 'name' : 'done');
    if (database.isNew && hasPlan) seedPlan(scope.local);
    if (database.isNew && weeks > 0) seedHistory(scope.local, clock.now(), weeks);
    // For looking into what the screens show.
    Object.assign(window, { forma: scope, driver });
    return scope;
  });
  return {
    container: { clock, haptics, errors: { report: (error) => console.error(error) } },
    active,
    voice: new VoiceEntry(createScriptedSpeech()),
    anonymousSettings: new SettingsStore(createMemorySettingsRepository()),
    enter: () => {
      session.start({
        account: { userId: USER, displayName: 'Ada', isNew: false },
        tokens: { access: 'preview', refresh: 'preview' },
      });
      return Promise.resolve(null);
    },
    startBackground: () => active.start(),
  };
}
