import { effects, radius, spacing } from '@forma/design';
import { View } from 'react-native';

import { Card, EmptyState, Glass, Glow, IconSquare, Note, Text } from '@/ui';

import { GalleryRow, GallerySection } from './GallerySection';

const padded = { padding: spacing.x16 };
const GLOW_SIZE = 120;

export const SurfacesSection = () => (
  <GallerySection title="Powierzchnie">
    <Card style={padded}>
      <Text variant="bodyRowStrong">Karta</Text>
    </Card>
    <Card style={padded} isSelected>
      <Text variant="bodyRowStrong">Karta wybrana</Text>
    </Card>
    <Glass cornerRadius={radius.button} style={padded}>
      <Text variant="bodyRowStrong">Szkło</Text>
    </Glass>
    <Note text="Od następnego razu zobaczysz tu porównanie z poprzednim tygodniem." />
    <GalleryRow>
      <IconSquare symbol="dumbbell.fill" size={30} />
      <IconSquare symbol="dumbbell.fill" size={36} />
      <IconSquare symbol="trophy.fill" size={42} tone="tint" />
      <IconSquare symbol="trophy.fill" size={56} tone="neutral" />
      <View>
        <Glow opacity={effects.glow.strong} style={{ width: GLOW_SIZE, height: GLOW_SIZE / 2 }} />
      </View>
    </GalleryRow>
    <EmptyState
      symbol="magnifyingglass"
      title="Nic nie znaleziono"
      description="Spokojny pusty stan bez przycisku."
    />
  </GallerySection>
);
