import type { SpeechRecognizer } from '../application/VoiceEntry';

const WORD_MS = 700;
const LEVEL_MS = 80;
const WAVE = 0.35;

/** For the preview in the browser: hears "sześćdziesiąt na dziesięć", word by word. */
export function createScriptedSpeech(sentence = 'sześćdziesiąt na dziesięć'): SpeechRecognizer {
  return {
    async listen(handlers) {
      const words = sentence.split(' ');
      let tick = 0;
      const level = setInterval(() => {
        tick += 1;
        handlers.onLevel(WAVE + WAVE * Math.sin(tick));
      }, LEVEL_MS);
      const timers = words.map((_, index) =>
        setTimeout(
          () => {
            const isLast = index === words.length - 1;
            handlers.onText(words.slice(0, index + 1).join(' '), isLast);
            if (isLast) clearInterval(level);
          },
          WORD_MS * (index + 1),
        ),
      );
      const end = () => {
        clearInterval(level);
        timers.forEach(clearTimeout);
      };
      return { stop: end, cancel: end };
    },
  };
}
