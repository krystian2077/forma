import { Listeners } from '@/core/application/Listeners';

import { parseSetUtterance, type Heard } from '../domain/parseSetUtterance';

/** Why the phone stopped without a sentence. */
export type SpeechProblem = 'no-speech' | 'denied' | 'unavailable' | 'interrupted' | 'failed';

export interface SpeechHandlers {
  onText(text: string, isFinal: boolean): void;
  /** From 0 (silence) to 1. */
  onLevel(level: number): void;
  /** Null when it simply stopped. */
  onEnd(problem: Exclude<SpeechProblem, 'no-speech'> | null): void;
}

export interface Listening {
  /** Ends, and gives what was heard so far. */
  stop(): void;
  /** Ends, and nothing more comes. */
  cancel(): void;
}

/** Speech recognition on this phone, in Polish, without the internet (ADR 0054). */
export interface SpeechRecognizer {
  /** Asks for the microphone the first time. */
  listen(handlers: SpeechHandlers, hints: readonly string[]): Promise<Listening>;
}

export type VoiceState =
  | { readonly kind: 'closed' }
  | { readonly kind: 'listening'; readonly text: string }
  | { readonly kind: 'heard'; readonly text: string; readonly heard: Heard }
  | { readonly kind: 'problem'; readonly problem: SpeechProblem };

/** Words the recognizer should expect: they decide what the numbers mean. */
const HINTS = [
  'na',
  'kilo',
  'powtórzeń',
  'razy',
  'i pół',
  'rozgrzewka',
  'lewa',
  'prawa',
  'tak samo',
];

const CLOSED: VoiceState = { kind: 'closed' };

/** Wpis głosem (docs/09 §8): listens for one sentence, then waits to be confirmed. */
export class VoiceEntry {
  private current: VoiceState = CLOSED;
  private listening: Listening | null = null;
  /** Each opening is its own: what an older one hears later is not this one's. */
  private session = 0;
  private readonly listeners = new Listeners();
  private readonly levels = new Listeners<number>();

  constructor(private readonly recognizer: SpeechRecognizer) {}

  readonly state = (): VoiceState => this.current;
  readonly subscribe = this.listeners.add;
  /** Many times a second: for an animation, not for drawing the screen again. */
  readonly subscribeLevel = this.levels.add;

  async open(): Promise<void> {
    this.listening?.cancel();
    this.listening = null;
    const session = ++this.session;
    this.set({ kind: 'listening', text: '' });
    const listening = await this.recognizer.listen(this.handlersFor(session), HINTS);
    if (session === this.session && this.current.kind === 'listening') this.listening = listening;
    else listening.cancel();
  }

  close(): void {
    this.session += 1;
    this.listening?.cancel();
    this.listening = null;
    this.set(CLOSED);
  }

  private handlersFor(session: number): SpeechHandlers {
    const isMine = () => session === this.session && this.current.kind === 'listening';
    return {
      onText: (text, isFinal) => {
        if (!isMine()) return;
        if (isFinal) this.hear(text);
        else this.set({ kind: 'listening', text });
      },
      onLevel: (level) => {
        if (isMine()) this.levels.tell(level);
      },
      onEnd: (problem) => {
        if (!isMine()) return;
        this.listening = null;
        const text = this.current.kind === 'listening' ? this.current.text : '';
        if (problem) this.set({ kind: 'problem', problem });
        else if (text.trim()) this.hear(text);
        else this.set({ kind: 'problem', problem: 'no-speech' });
      },
    };
  }

  private hear(text: string): void {
    const listening = this.listening;
    this.listening = null;
    this.set({ kind: 'heard', text, heard: parseSetUtterance(text) });
    // After the state: whatever the end brings belongs to nobody now.
    listening?.cancel();
  }

  private set(state: VoiceState): void {
    this.current = state;
    this.listeners.tell();
  }
}
