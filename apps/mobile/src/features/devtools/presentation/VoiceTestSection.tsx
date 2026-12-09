import { spacing } from '@forma/design';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import file from '../../../../../../content/voice-test/phrases.json';
import { isUnderstood, type Phrase } from '@/features/voice';
import { speechRecognizer, speechSupport } from '@/platform/speech/speechRecognizer';
import { SecondaryButton, Text, TextButton } from '@/ui';

import { GallerySection } from './GallerySection';

const PHRASES = file.phrases as readonly Phrase[];
const PERCENT = 100;

interface Result {
  readonly heard: string;
  readonly isRight: boolean;
  /** From the last word heard to the final text. */
  readonly latencyMs: number;
}

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

function Summary({ results }: { readonly results: readonly Result[] }) {
  const right = results.filter(({ isRight }) => isRight).length;
  const share = results.length ? Math.round((right / results.length) * PERCENT) : 0;
  const latency = median(results.map(({ latencyMs }) => latencyMs));
  return (
    <Text variant="footnote">
      {`Trafione: ${right}/${results.length} (${share}%) · mediana opóźnienia: ${latency} ms`}
    </Text>
  );
}

function useSupport(): string {
  const [support, setSupport] = useState('Sprawdzam…');
  useEffect(() => {
    speechSupport().then(
      ({ onDevice, polish }) =>
        setSupport(`Na urządzeniu: ${onDevice ? 'tak' : 'nie'} · pl-PL: ${polish ? 'tak' : 'nie'}`),
      () => setSupport('Rozpoznawanie niedostępne'),
    );
  }, []);
  return support;
}

/** Development only: reads the sixty test sentences aloud, one by one, and counts (docs/09 §8). */
export function VoiceTestSection() {
  const support = useSupport();
  const [results, setResults] = useState<readonly Result[]>([]);
  const [live, setLive] = useState('');
  const lastWord = useRef(0);
  const phrase = PHRASES[results.length];
  const listen = (current: Phrase) => {
    setLive('');
    void speechRecognizer.listen(
      {
        onText(text, isFinal) {
          setLive(text);
          if (!isFinal) {
            lastWord.current = performance.now();
            return;
          }
          const latencyMs = Math.round(performance.now() - lastWord.current);
          const result = { heard: text, isRight: isUnderstood(text, current), latencyMs };
          setResults((done) => [...done, result]);
        },
        onLevel: () => undefined,
        onEnd: (problem) => setLive((text) => (problem ? `Błąd: ${problem}` : text)),
      },
      [],
    );
  };
  const last = results.at(-1);
  return (
    <GallerySection title="Głos: trafność (60 zdań)">
      <View style={{ gap: spacing.x8 }}>
        <Text variant="footnote">{support}</Text>
        <Summary results={results} />
        {last ? (
          <Text variant="footnote">{`${last.isRight ? '✓' : '✗'} usłyszane: „${last.heard}”`}</Text>
        ) : null}
        {phrase ? (
          <>
            <Text variant="headline">{`${results.length + 1}. ${phrase.text || '(cisza)'}`}</Text>
            <Text variant="footnote">{live}</Text>
            <SecondaryButton label="Powiedz to zdanie" onPress={() => listen(phrase)} />
            <TextButton
              label="Pomiń zdanie"
              onPress={() =>
                setResults((done) => [...done, { heard: '', isRight: false, latencyMs: 0 }])
              }
            />
          </>
        ) : (
          <Text variant="headline">Koniec</Text>
        )}
        <TextButton label="Od początku" onPress={() => setResults([])} />
      </View>
    </GallerySection>
  );
}
