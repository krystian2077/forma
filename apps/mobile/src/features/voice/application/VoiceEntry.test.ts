import { createFakeSpeech } from '../testing/fakeSpeech';
import { VoiceEntry } from './VoiceEntry';

function setUp() {
  const { speech, recognizer } = createFakeSpeech();
  const voice = new VoiceEntry(recognizer);
  return { voice, speech };
}

describe('saying a set', () => {
  it('starts closed, and listens when opened', async () => {
    const { voice, speech } = setUp();
    expect(voice.state()).toEqual({ kind: 'closed' });

    await voice.open();

    expect(voice.state()).toEqual({ kind: 'listening', text: '' });
    expect(speech.starts).toBe(1);
    expect(speech.hints).toContain('na');
  });

  it('shows the words as they come', async () => {
    const { voice, speech } = setUp();
    await voice.open();

    speech.say('sześćdziesiąt', false);

    expect(voice.state()).toEqual({ kind: 'listening', text: 'sześćdziesiąt' });
  });

  it('stops listening once the sentence is over, and waits to be confirmed', async () => {
    const { voice, speech } = setUp();
    await voice.open();

    speech.say('sześćdziesiąt na dziesięć');

    expect(voice.state()).toMatchObject({
      kind: 'heard',
      text: 'sześćdziesiąt na dziesięć',
      heard: { kind: 'set', grams: 60_000, reps: 10 },
    });
    expect(speech.isListening()).toBe(false);
  });

  it('takes what was heard when the phone stops on its own', async () => {
    const { voice, speech } = setUp();
    await voice.open();
    speech.say('sto na pięć', false);

    speech.end();

    expect(voice.state()).toMatchObject({ kind: 'heard', heard: { grams: 100_000, reps: 5 } });
  });

  it('says so when nothing was heard', async () => {
    const { voice, speech } = setUp();
    await voice.open();

    speech.end();

    expect(voice.state()).toEqual({ kind: 'problem', problem: 'no-speech' });
  });

  it.each(['denied', 'unavailable', 'interrupted', 'failed'] as const)(
    'says so when the phone cannot listen (%s)',
    async (problem) => {
      const { voice, speech } = setUp();
      await voice.open();

      speech.end(problem);

      expect(voice.state()).toEqual({ kind: 'problem', problem });
    },
  );

  it('listens again', async () => {
    const { voice, speech } = setUp();
    await voice.open();
    speech.say('dzień dobry');

    await voice.open();

    expect(voice.state()).toEqual({ kind: 'listening', text: '' });
    expect(speech.starts).toBe(2);
  });

  it('stops listening for good when closed, and forgets what was heard', async () => {
    const { voice, speech } = setUp();
    await voice.open();
    speech.say('sześćdziesiąt', false);

    voice.close();
    speech.say('na dziesięć');

    expect(voice.state()).toEqual({ kind: 'closed' });
    expect(speech.cancels).toBe(1);
  });

  it('tells about every change, but not about the loudness', async () => {
    const { voice, speech } = setUp();
    const changes = jest.fn();
    const levels = jest.fn();
    voice.subscribe(changes);
    voice.subscribeLevel(levels);
    await voice.open();

    speech.level(0.4);
    speech.say('sześćdziesiąt na dziesięć');

    expect(changes).toHaveBeenCalledTimes(2);
    expect(levels).toHaveBeenCalledWith(0.4);
  });

  it('keeps the same state object until something changes', async () => {
    const { voice } = setUp();
    await voice.open();
    expect(voice.state()).toBe(voice.state());
  });
});
