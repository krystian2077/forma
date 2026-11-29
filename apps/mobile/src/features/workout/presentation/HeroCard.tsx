import { effects, radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, Glow, makeStyles } from '@/ui';

const GLOW_SIZE = 400;

export function HeroCard({ children }: { readonly children: ReactNode }) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.cardHero} style={styles.hero}>
      <View pointerEvents="none" style={styles.clip}>
        <Glow opacity={effects.glow.medium} style={styles.glow} />
      </View>
      {children}
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  hero: { padding: spacing.x22, gap: spacing.x18 },
  // The glow is clipped, the shadow of the button is not.
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.cardHero,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  glow: { position: 'absolute', top: -160, right: -140, width: GLOW_SIZE, height: GLOW_SIZE },
}));
