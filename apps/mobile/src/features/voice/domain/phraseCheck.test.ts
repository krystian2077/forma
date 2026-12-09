import file from '../../../../../../content/voice-test/phrases.json';

import { isUnderstood, understood, type Phrase } from './phraseCheck';

const phrases = file.phrases as readonly Phrase[];

describe('the test sentences of content/voice-test', () => {
  it('are sixty', () => {
    expect(phrases).toHaveLength(60);
  });

  it.each(phrases.map((phrase) => [phrase.text, phrase] as const))(
    '„%s” is understood as written',
    (text, phrase) => {
      expect(understood(text, phrase.takes)).toEqual(phrase.expected);
    },
  );

  it('a sentence heard wrong is not counted as right', () => {
    const [first] = phrases;
    expect(first && isUnderstood('sześćdziesiąt na jedenaście', first)).toBe(false);
    expect(first && isUnderstood(first.text, first)).toBe(true);
  });
});
