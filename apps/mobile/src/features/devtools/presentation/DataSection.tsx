import { spacing } from '@forma/design';
import { useState } from 'react';
import { View } from 'react-native';

import { BarChart, MiniChart, ProgressSegments, Ring, SecondaryButton, StatTile } from '@/ui';

import { GalleryRow, GallerySection } from './GallerySection';

const TOTAL = 5;
const WEIGHTS = [40, 42.5, 42.5, 47.5, 45, 50];
const WEEK = [12, 6, 14, 8, 11, 4, 13];

export function DataSection() {
  const [done, setDone] = useState(1);
  return (
    <GallerySection title="Dane">
      <ProgressSegments total={TOTAL} completed={done} accessibilityLabel="Ćwiczenia" />
      <SecondaryButton
        label="Następny krok"
        onPress={() => setDone((value) => (value + 1) % (TOTAL + 1))}
      />
      <GalleryRow>
        <Ring
          diameter={30}
          thickness={4}
          progress={done / TOTAL}
          accessibilityLabel="Postęp, mały"
        />
        <Ring
          diameter={96}
          thickness={12}
          progress={done / TOTAL}
          accessibilityLabel="Postęp, duży"
        />
        <MiniChart
          values={WEIGHTS}
          width={180}
          height={64}
          accessibilityLabel="Hip thrust, wzrost o 10 kg"
        />
      </GalleryRow>
      <BarChart values={WEEK} currentIndex={6} height={72} accessibilityLabel="Serie w tygodniu" />
      <View style={{ flexDirection: 'row', gap: spacing.x10 }}>
        <StatTile label="Waga" value="61,4" unit="kg" style={{ flex: 1 }} />
        <StatTile label="Czas" value="1:58" style={{ flex: 1 }} />
      </View>
    </GallerySection>
  );
}
