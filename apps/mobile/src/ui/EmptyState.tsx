import { effects, layout, radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AccentSurface } from './AccentSurface';
import { Glow } from './Glow';
import { IconSquare } from './IconSquare';
import { Symbol, type SymbolName } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  /** Symbol tile, or any drawing (e.g. the dashed chart of an empty history). */
  readonly symbol?: SymbolName;
  readonly artwork?: ReactNode;
  /** `hero` is the big accent tile with a glow; `quiet` the neutral 64 pt tile. */
  readonly emphasis?: 'hero' | 'quiet';
  readonly children?: ReactNode;
}

const HERO_ICON = 40;

function HeroTile({ symbol }: { readonly symbol: SymbolName }) {
  const styles = useStyles();
  return (
    <AccentSurface
      cornerRadius={radius.icon84}
      sheen="strong"
      shadow={effects.heroIconShadow}
      style={styles.hero}
    >
      <Symbol name={symbol} size={HERO_ICON} color="onAccent" />
    </AccentSurface>
  );
}

export function EmptyState(props: EmptyStateProps) {
  const { title, description, symbol, artwork, emphasis = 'quiet', children } = props;
  const styles = useStyles();
  const isHero = emphasis === 'hero';
  return (
    <View>
      <View style={styles.intro}>
        {isHero ? <Glow opacity={effects.glow.medium} style={styles.glow} /> : null}
        {artwork}
        {symbol && isHero ? <HeroTile symbol={symbol} /> : null}
        {symbol && !isHero ? <IconSquare symbol={symbol} size={64} tone="neutral" /> : null}
        <Text variant={isHero ? 'title2' : 'title2Small'} align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text
          variant="paragraph"
          color="textSecondary"
          align="center"
          style={isHero ? styles.heroDescription : styles.description}
        >
          {description}
        </Text>
      </View>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  intro: { alignItems: 'center', gap: spacing.x14 },
  // 240×180 at top −30 in the mockup, extended by the 60 pt blur on every side.
  glow: { position: 'absolute', top: -90, alignSelf: 'center', width: 360, height: 300 },
  hero: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  description: { maxWidth: layout.emptyStateTextWidth },
  heroDescription: { maxWidth: layout.emptyStateHeroTextWidth },
  actions: { marginTop: 30, gap: spacing.x10 },
}));
