import type { ReactNode } from 'react';

import { VoiceEntry, type SpeechHandlers, type SpeechRecognizer } from '../application/VoiceEntry';
import { VoiceProvider } from '../presentation/VoiceContext';

/** A recognizer the test speaks through. */
export function createFakeSpeech() {
  let handlers: SpeechHandlers | null = null;
  const speech = {
    starts: 0,
    stops: 0,
    cancels: 0,
    hints: [] as readonly string[],
    isListening: () => handlers !== null,
    /** What the phone hears, word by word: the last part is final. */
    say(text: string, isFinal = true) {
      handlers?.onText(text, isFinal);
    },
    level(value: number) {
      handlers?.onLevel(value);
    },
    end(problem: Parameters<SpeechHandlers['onEnd']>[0] = null) {
      const current = handlers;
      handlers = null;
      current?.onEnd(problem);
    },
  };
  const recognizer: SpeechRecognizer = {
    async listen(next, hints) {
      speech.starts += 1;
      speech.hints = hints;
      handlers = next;
      return {
        stop: () => {
          speech.stops += 1;
          speech.end();
        },
        cancel: () => {
          speech.cancels += 1;
          handlers = null;
        },
      };
    },
  };
  return { speech, recognizer };
}

/** The entry, its fake recognizer, and the provider around a screen under test. */
export function createTestVoice() {
  const { speech, recognizer } = createFakeSpeech();
  const voice = new VoiceEntry(recognizer);
  const wrap = (page: ReactNode) => <VoiceProvider voice={voice}>{page}</VoiceProvider>;
  return { voice, speech, wrap };
}
