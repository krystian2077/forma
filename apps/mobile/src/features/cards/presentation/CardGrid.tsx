import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { Appear, makeStyles, useHaptics, useLargeText } from '@/ui';

import { MOST_CARDS, type CardScreen } from '../domain/layout';
import { useCards, type ShownCard } from './CardsContext';

const HOLD_MS = 400;

interface PlaceProps {
  readonly card: ShownCard;
  readonly index: number;
  readonly onHold: () => void;
}

function Place({ card: { placed, definition }, index, onHold }: PlaceProps) {
  const styles = useStyles();
  const isLargeText = useLargeText();
  const { hasData } = definition.useSummary();
  const hold = useMemo(
    () =>
      Gesture.LongPress()
        .minDuration(HOLD_MS)
        .onStart(() => {
          'worklet';
          scheduleOnRN(onHold);
        }),
    [onHold],
  );
  if (!hasData) return null;
  const isSmall = placed.size === 'small' && !isLargeText;
  return (
    <GestureDetector gesture={hold}>
      <View collapsable={false} style={isSmall ? styles.small : styles.large}>
        <Appear index={index + 1} style={styles.card}>
          <definition.Card size={placed.size} config={placed.config} />
        </Appear>
      </View>
    </GestureDetector>
  );
}

/** The cards a person chose: two small ones next to each other make a row. */
export function CardGrid({ screen }: { readonly screen: CardScreen }) {
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const cards = useCards(screen);
  const edit = useMemo(
    () => () => {
      haptics.press();
      if (screen === 'plan') router.push('/plan/sections');
      else router.push({ pathname: '/cards/[screen]', params: { screen } });
    },
    [haptics, router, screen],
  );
  return (
    <View style={styles.grid}>
      {cards.slice(0, MOST_CARDS).map((card, index) => (
        <Place key={card.placed.type} card={card} index={index} onHold={edit} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.x12,
    marginTop: spacing.x12,
  },
  // What is left between two of them is the gap.
  small: { width: '48.4%' },
  large: { width: '100%' },
  card: { flex: 1 },
}));
