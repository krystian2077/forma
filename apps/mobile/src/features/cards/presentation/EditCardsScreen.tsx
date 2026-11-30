import { layout, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  EditBar,
  EditCard,
  LockedCard,
  makeStyles,
  Segmented,
  Symbol,
  Text,
  Touchable,
  useDrag,
  type Drag,
} from '@/ui';

import { MOST_CARDS, type CardScreen, type CardSize } from '../domain/layout';
import { useCards, useLayouts, type ShownCard } from './CardsContext';

const SWITCH_WIDTH = 116;

interface SizeProps extends ShownCard {
  readonly screen: CardScreen;
}

function Size({ placed, definition, screen }: SizeProps) {
  const { t } = useTranslation();
  const layouts = useLayouts();
  if (definition.sizes.length < 2) return null;
  return (
    <Segmented<CardSize>
      accessibilityLabel={t('cards.size')}
      width={SWITCH_WIDTH}
      value={placed.size}
      onChange={(size) => layouts.resize(screen, placed.type, size)}
      options={[
        { value: 'small', label: t('cards.small') },
        { value: 'large', label: t('cards.large') },
      ]}
    />
  );
}

interface RowProps {
  readonly screen: CardScreen;
  readonly card: ShownCard;
  readonly index: number;
  readonly count: number;
  readonly drag: Drag;
  readonly onMove: (from: number, to: number) => void;
}

function Choose({ definition }: ShownCard) {
  const { t } = useTranslation();
  const router = useRouter();
  const { settings } = definition;
  if (!settings) return null;
  return (
    <Touchable
      accessibilityLabel={`${t('cards.choose')}: ${t(`cards.name.${definition.type}`)}`}
      hitSlop={12}
      onPress={() => router.push(settings)}
    >
      <Text variant="calloutStrong" color="accent">
        {t('cards.choose')}
      </Text>
    </Touchable>
  );
}

function Row({ screen, card, index, count, drag, onMove }: RowProps) {
  const { t } = useTranslation();
  const layouts = useLayouts();
  const { placed, definition } = card;
  const { hasData, detail } = definition.useSummary();
  return (
    <EditCard
      title={t(`cards.name.${definition.type}`)}
      detail={detail}
      note={hasData ? undefined : t('cards.noData')}
      control={
        <>
          <Size {...card} screen={screen} />
          <Choose {...card} />
        </>
      }
      index={index}
      count={count}
      drag={drag}
      labels={{
        handle: t('reorder.handle'),
        up: t('reorder.up'),
        down: t('reorder.down'),
        remove: t('cards.remove'),
      }}
      onMove={onMove}
      onRemove={() => layouts.remove(screen, placed.type)}
    />
  );
}

function AddButton({ screen }: { readonly screen: CardScreen }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={t('cards.add')}
      scale="card"
      onPress={() => router.push({ pathname: '/cards/add', params: { screen } })}
      style={styles.add}
    >
      <Symbol name="plus" size={14} color="accent" />
      <Text variant="bodyRowStrong" color="accent">
        {t('cards.add')}
      </Text>
    </Touchable>
  );
}

/** What always stays at the top of a screen. */
const LOCKED = { home: 'today', history: 'calendar', plan: 'days' } as const;

/** MainEdycja and HistoriaEdycja. Every change counts at once; "Gotowe" only leaves. */
export function EditCardsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const params = useLocalSearchParams<{ screen: string }>();
  const screen: CardScreen = params.screen === 'history' ? 'history' : 'home';
  const layouts = useLayouts();
  const cards = useCards(screen);
  const drag = useDrag();
  const move = useCallback(
    (from: number, to: number) => {
      const [held, onto] = [cards[from], cards[to]];
      if (held && onto) layouts.move(screen, held.placed.type, onto.placed.type);
    },
    [cards, layouts, screen],
  );
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <EditBar
        title={t(`cards.title.${screen}`)}
        restore={t('cards.restore')}
        done={t('done')}
        onRestore={() => layouts.restore(screen)}
        onDone={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="detail" color="textSecondary" style={styles.lead}>
          {t(`cards.lead.${screen}`)}
        </Text>
        <LockedCard
          title={t(`cards.locked.${LOCKED[screen]}.title`)}
          detail={t(`cards.locked.${LOCKED[screen]}.detail`)}
        />
        {cards.map((card, index) => (
          <Row
            key={card.placed.type}
            screen={screen}
            card={card}
            index={index}
            count={cards.length}
            drag={drag}
            onMove={move}
          />
        ))}
        <AddButton screen={screen} />
        <Text variant="footnote" color="textTertiary" align="center">
          {t('cards.count', { count: Math.min(cards.length, MOST_CARDS), most: MOST_CARDS })}
          {' · '}
          {t('cards.holdHint')}
        </Text>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.x10 },
  lead: { marginHorizontal: spacing.x4, marginBottom: spacing.x18 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.x10,
    minHeight: 52,
    marginTop: spacing.x2,
    marginBottom: spacing.x12,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.fill3,
  },
}));
