import {
  ExpoSpeechRecognitionModule as Speech,
  type ExpoSpeechRecognitionErrorCode,
} from 'expo-speech-recognition';

/** Fits the SpeechRecognizer port of voice; the platform knows no features. */
type Problem = 'denied' | 'unavailable' | 'interrupted' | 'failed';

interface Handlers {
  onText(text: string, isFinal: boolean): void;
  onLevel(level: number): void;
  onEnd(problem: Problem | null): void;
}

interface Listening {
  stop(): void;
  cancel(): void;
}

const LOCALE = 'pl-PL';
/** The module reports loudness from -2 to 10; 0 and below is silence. */
const LOUDEST = 10;
const LEVEL_EVERY_MS = 50;

/** An end without a sentence is not a problem: the entry says "nothing was heard" itself. */
const QUIET: readonly ExpoSpeechRecognitionErrorCode[] = ['aborted', 'no-speech', 'speech-timeout'];

function problemOf(code: ExpoSpeechRecognitionErrorCode): Problem | null {
  if (QUIET.includes(code)) return null;
  if (code === 'interrupted') return 'interrupted';
  // Permission was given before start, so "not-allowed" means no Polish on this phone itself.
  const isMissing = ['not-allowed', 'language-not-supported', 'service-not-allowed'].includes(code);
  return isMissing ? 'unavailable' : 'failed';
}

const NOTHING: Listening = { stop: () => undefined, cancel: () => undefined };

function start(hints: readonly string[]): void {
  Speech.start({
    lang: LOCALE,
    interimResults: true,
    // Never over the network: the voice stays on the phone (docs/12).
    requiresOnDeviceRecognition: true,
    addsPunctuation: false,
    continuous: false,
    contextualStrings: [...hints],
    // Music in the headphones gets quieter instead of stopping.
    iosCategory: {
      category: 'playAndRecord',
      categoryOptions: ['duckOthers', 'allowBluetooth', 'defaultToSpeaker'],
      mode: 'measurement',
    },
    volumeChangeEventOptions: { enabled: true, intervalMillis: LEVEL_EVERY_MS },
  });
}

/** Apple's speech recognition on this iPhone, in Polish, without the internet (ADR 0054). */
export const speechRecognizer = {
  async listen(handlers: Handlers, hints: readonly string[]): Promise<Listening> {
    const { granted } = await Speech.requestPermissionsAsync();
    if (!granted) {
      handlers.onEnd('denied');
      return NOTHING;
    }
    let problem: Problem | null = null;
    let isOver = false;
    const subscriptions = [
      Speech.addListener('result', ({ results, isFinal }) =>
        handlers.onText(results[0]?.transcript ?? '', isFinal),
      ),
      Speech.addListener('volumechange', ({ value }) =>
        handlers.onLevel(Math.min(Math.max(value / LOUDEST, 0), 1)),
      ),
      Speech.addListener('error', ({ error }) => (problem = problemOf(error))),
      Speech.addListener('end', () => finish(true)),
    ];
    function finish(isHeard: boolean) {
      if (isOver) return;
      isOver = true;
      subscriptions.forEach((subscription) => subscription.remove());
      if (isHeard) handlers.onEnd(problem);
    }
    start(hints);
    return {
      stop: () => Speech.stop(),
      cancel: () => {
        finish(false);
        Speech.abort();
      },
    };
  },
};

/** For the developer screen: can this iPhone hear Polish without internet? */
export async function speechSupport(): Promise<{ onDevice: boolean; polish: boolean }> {
  const onDevice = Speech.supportsOnDeviceRecognition();
  const { locales } = await Speech.getSupportedLocales({});
  return { onDevice, polish: locales.includes(LOCALE) };
}
