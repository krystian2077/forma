import { spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { SectionHeader } from '@/ui';

interface GallerySectionProps {
  readonly title: string;
  readonly children: ReactNode;
}

export const GallerySection = ({ title, children }: GallerySectionProps) => (
  <View style={{ marginTop: spacing.x22, gap: spacing.x12 }}>
    <SectionHeader title={title} />
    {children}
  </View>
);

export const GalleryRow = ({ children }: { readonly children: ReactNode }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.x8 }}>
    {children}
  </View>
);
