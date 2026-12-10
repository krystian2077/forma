import { createApi } from '@forma/api';

import type { Haptics } from '@/core/application/Haptics';
import {
  AuthSession,
  createApiAccountGateway,
  createPhoneSessionStore,
  createSignIn,
  expoAppleSignIn,
  type Enter,
  type SignIn,
} from '@/features/account';
import { createMemorySettingsRepository, SettingsStore } from '@/features/settings';
import { watchPhone } from '@/features/sync';
import { systemClock } from '@/platform/clock/systemClock';
import { API_URL, SENTRY_DSN } from '@/platform/config/config';
import { openDatabase } from '@/platform/db/openDatabase';
import { createPhotoFiles } from '@/platform/photos/photoFiles';
import { imagePicker } from '@/platform/photos/pickPhoto';
import { appleHealth } from '@/platform/health/appleHealth';
import { createHaptics, type HapticEvent } from '@/platform/haptics/createHaptics';
import { expoHapticEngine } from '@/platform/haptics/expoHapticEngine';
import { uuidGenerator } from '@/platform/ids/ids';
import { createSentryReporter } from '@/platform/sentry/createSentryReporter';
import { expoNotifier } from '@/platform/notifications/expoNotifier';
import { phoneTimers } from '@/platform/timers/phoneTimers';

import { openAccountScope } from './AccountScope';
import { ActiveAccount } from './ActiveAccount';
import { VoiceEntry } from '@/features/voice';
import { speechRecognizer } from '@/platform/speech/speechRecognizer';
import type { Container } from './container';

export interface App {
  readonly container: Container;
  readonly active: ActiveAccount;
  readonly enter: Enter;
  /** Settings of nobody: the defaults, until somebody signs in. */
  readonly anonymousSettings: SettingsStore;
  /** Wpis głosem: nothing of it is kept, so it belongs to nobody. */
  readonly voice: VoiceEntry;
  /** What can wait until the first frame is on the screen. */
  startBackground(): void;
}

const OPTIONAL: Partial<Record<HapticEvent, 'setSaved' | 'record' | 'restEnd' | 'workoutEnd'>> = {
  setSaved: 'setSaved',
  record: 'record',
  restEnd: 'restEnd',
  workoutEnd: 'workoutEnd',
};

const createSettingsAwareHaptics = (settings: () => SettingsStore): Haptics =>
  createHaptics(expoHapticEngine, (event) => {
    const name = OPTIONAL[event];
    return name ? settings().get(`haptics.${name}`) : true;
  });

interface Entrance {
  readonly baseUrl: string;
  /** Apple and the server; the build for automated tests enters without them. */
  readonly signIn?: SignIn;
}

/** The only place where ports meet their adapters (docs/17 §2.3). */
export function createApp(): App {
  return composeApp({ baseUrl: API_URL ?? '' });
}

export function composeApp({ baseUrl, signIn: given }: Entrance): App {
  const gateway = createApiAccountGateway(createApi({ baseUrl, accessToken: () => undefined }));
  const session = new AuthSession(createPhoneSessionStore(), gateway);
  const signIn = given ?? createSignIn({ apple: expoAppleSignIn, gateway });
  const anonymousSettings = new SettingsStore(createMemorySettingsRepository());
  const settings = (): SettingsStore => active.current()?.settings ?? anonymousSettings;
  const errors = createSentryReporter({
    dsn: SENTRY_DSN,
    isAllowed: () => settings().get('privacy.crashReports'),
  });
  const active: ActiveAccount = new ActiveAccount(session, (userId) =>
    openAccountScope(userId, {
      session,
      baseUrl,
      clock: systemClock,
      ids: uuidGenerator,
      open: openDatabase,
      send: (request) => fetch(request),
      timers: phoneTimers,
      notifier: expoNotifier,
      photos: { files: createPhotoFiles, picker: imagePicker },
      health: appleHealth,
      watch: watchPhone,
      onCrash: (error) => errors.report(error),
    }),
  );

  return {
    container: {
      clock: systemClock,
      haptics: createSettingsAwareHaptics(settings),
      errors,
    },
    active,
    anonymousSettings,
    voice: new VoiceEntry(speechRecognizer),
    async enter() {
      const result = await signIn();
      if (!result.ok) return result.error;
      session.start(result.value);
      return null;
    },
    startBackground() {
      errors.start();
      active.start();
    },
  };
}
