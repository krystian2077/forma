import { radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { useModules } from '@/composition/modules';
import { Card, ChipRow, makeStyles, Sheet, Symbol, Text, Touchable, useLargeText } from '@/ui';

import { MOST_CARDS, type CardScreen } from '../domain/layout';
import { useCards, useCatalog, useLayouts } from './CardsContext';

const MARK = 24;

interface Place {
  readonly screen: CardScreen;
  readonly isAdded: boolean;
  readonly isFull: boolean;
}

interface TileProps extends Place {
  readonly definition: CardDefinition;
}

function Mark({ isAdded, isFull }: Pick<Place, 'isAdded' | 'isFull'>) {
  const styles = useStyles();
  const state = isAdded ? styles.added : isFull ? styles.full : styles.toAdd;
  return (
    <View style={[styles.mark, state]}>
      <Symbol
        name={isAdded ? 'checkmark' : 'plus'}
        size={11}
        color={isFull && !isAdded ? 'textTertiary' : 'onAccent'}
        weight="bold"
      />
    </View>
  );
}

function useNote(definition: CardDefinition, { recommended, hasData }: CardSummary) {
  const { t } = useTranslation();
  const modules = useModules();
  const { module } = definition;
  if (module && !modules.isActive(module)) {
    return t('cards.withModule', { name: t(`modules.${module}.name`) });
  }
  if (!hasData) return t('cards.noData');
  return recommended ? t('cards.recommendedFor', { why: recommended }) : null;
}

function Tile({ definition, screen, isAdded, isFull }: TileProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const layouts = useLayouts();
  const modules = useModules();
  const isLarge = useLargeText();
  const summary = definition.useSummary();
  const note = useNote(definition, summary);
  const { type, module, sizes, Preview } = definition;
  const name = t(`cards.name.${type}`);
  const isBlocked = isFull && !isAdded;
  const toggle = () => {
    if (isAdded) return layouts.remove(screen, type);
    if (module) modules.setOn(module, true);
    layouts.add(screen, type, sizes[0]);
  };
  return (
    <Touchable
      accessibilityLabel={[name, summary.detail, note].filter(Boolean).join(', ')}
      accessibilityState={{ selected: isAdded, disabled: isBlocked }}
      disabled={isBlocked}
      feedback="selection"
      scale="card"
      onPress={toggle}
      style={[isLarge ? styles.wide : styles.half, isBlocked && styles.blocked]}
    >
      <Card style={[styles.card, isAdded && styles.chosen]}>
        <View style={styles.preview} accessibilityElementsHidden>
          <Preview />
        </View>
        <View style={styles.foot}>
          <View style={styles.texts}>
            <Text variant="subheadStrong">{name}</Text>
            <Text variant="footnote" color="textSecondary">
              {summary.detail}
            </Text>
          </View>
          <Mark isAdded={isAdded} isFull={isFull} />
        </View>
        {note ? (
          <Text variant="caption" color="accent">
            {note}
          </Text>
        ) : null}
      </Card>
    </Touchable>
  );
}

type Category = CardDefinition['category'] | null;

/** MainDodajKarte and HistoriaDodajKarte. */
export function AddCardSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const params = useLocalSearchParams<{ screen: string }>();
  const screen: CardScreen = params.screen === 'history' ? 'history' : 'home';
  const catalog = useCatalog(screen);
  const cards = useCards(screen);
  const [category, setCategory] = useState<Category>(null);
  // Cards of modules that are off keep their places: switched on, they must not push one out.
  const isFull = useLayouts().cards(screen).length >= MOST_CARDS;
  const isAdded = ({ type }: CardDefinition) => cards.some(({ placed }) => placed.type === type);
  const categories = [...new Set(catalog.map((one) => one.category))];
  const shown = catalog.filter((one) => category === null || one.category === category);
  return (
    <Sheet title={t('cards.add')} closeLabel={t('close')} onClose={() => router.back()}>
      <ChipRow<Category>
        value={category}
        onChange={setCategory}
        options={[
          { value: null, label: t('cards.all') },
          ...categories.map((value) => ({ value, label: t(`cards.category.${value}`) })),
        ]}
      />
      <Text variant="footnote" color="textSecondary">
        {isFull
          ? t('cards.full', { most: MOST_CARDS })
          : t('cards.count', { count: cards.length, most: MOST_CARDS })}
      </Text>
      <View style={styles.grid}>
        {shown.map((definition) => (
          <Tile
            key={definition.type}
            definition={definition}
            screen={screen}
            isAdded={isAdded(definition)}
            isFull={isFull}
          />
        ))}
      </View>
    </Sheet>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.x10,
  },
  half: { width: '48.6%' },
  wide: { width: '100%' },
  blocked: { opacity: 0.5 },
  card: { flex: 1, padding: spacing.x12, gap: spacing.x8 },
  chosen: { borderWidth: 2, borderColor: colors.accent },
  preview: {
    height: 64,
    borderRadius: radius.icon42,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: spacing.x14,
  },
  foot: { flexDirection: 'row', alignItems: 'center', gap: spacing.x8 },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
  mark: {
    width: MARK,
    height: MARK,
    borderRadius: MARK / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  added: { backgroundColor: colors.success },
  toAdd: { backgroundColor: colors.accent },
  full: { backgroundColor: colors.fill2 },
}));
