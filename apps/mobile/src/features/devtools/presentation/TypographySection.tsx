import { typography, type TextVariant } from '@forma/design';

import { Text } from '@/ui';

import { GallerySection } from './GallerySection';

const VARIANTS = Object.keys(typography) as TextVariant[];

export const TypographySection = () => (
  <GallerySection title="Typografia">
    {VARIANTS.map((variant) => (
      <Text key={variant} variant={variant}>
        {`${variant} 3 × 8–12`}
      </Text>
    ))}
  </GallerySection>
);
