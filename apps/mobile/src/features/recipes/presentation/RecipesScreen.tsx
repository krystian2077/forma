import { radius, spacing, effects } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useToday } from '@/composition/useToday';
import { usePlan } from '@/features/plan';
import {
  Card,
  ChipRow,
  EmptyState,
  Glow,
  makeStyles,
  PrimaryButton,
  ScreenPush,
  SearchField,
  SectionHeader,
  Symbol,
  Text,
  Touchable,
  useLargeText,
} from '@/ui';

import { CATEGORIES, found, recommended, type Category, type Recipe } from '../domain/recipe';
import { useRecipes } from './RecipeContext';
import { useRecipeTexts } from './useRecipeTexts';

const ICONS = {
  breakfast: 'sunrise.fill',
  lunch: 'fork.knife',
  snack: 'leaf.fill',
  afterWorkout: 'bolt.fill',
} as const;

function Tile({
  recipe,
  isLarge = false,
}: {
  readonly recipe: Recipe;
  readonly isLarge?: boolean;
}) {
  const router = useRouter();
  const styles = useStyles();
  const { t } = useTranslation();
  const { about } = useRecipeTexts();
  const { id, title, category, protein } = recipe;
  const detail =
    isLarge && protein
      ? `${about(recipe)} · ${t('recipes.protein', { count: protein })}`
      : about(recipe);
  return (
    <Touchable
      accessibilityLabel={`${title}, ${detail}`}
      scale="card"
      onPress={() => router.push({ pathname: '/recipes/[id]', params: { id } })}
      style={isLarge ? styles.full : styles.half}
    >
      <Card cornerRadius={radius.cardTile} style={styles.tile}>
        <Glow opacity={effects.glow.medium} style={styles.glow} />
        <View style={styles.icon}>
          <Symbol name={ICONS[category]} size={18} color="accent" />
        </View>
        <View style={styles.texts}>
          <Text variant={isLarge ? 'title3' : 'bodyRowStrong'}>{title}</Text>
          <Text variant="footnote" color="textSecondary">
            {detail}
          </Text>
        </View>
      </Card>
    </Touchable>
  );
}

/** Only on a day of the plan: on other days nobody asked what to eat after a workout. */
function useRecommended(): Recipe | null {
  const { isoWeekday } = useToday();
  const days = usePlan()?.days ?? [];
  const best = recommended(useRecipes());
  return days.some(({ weekdays }) => weekdays.includes(isoWeekday)) ? best : null;
}

function All() {
  const { t } = useTranslation();
  const styles = useStyles();
  const recipes = useRecipes();
  const best = useRecommended();
  const { count } = useRecipeTexts();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const shown = found(recipes, query, category);
  const isWhole = query.trim() === '' && category === null;
  return (
    <>
      <SearchField
        placeholder={t('recipes.search')}
        clearLabel={t('library.clear')}
        value={query}
        onChange={setQuery}
      />
      <View style={styles.chips}>
        <ChipRow<Category | null>
          value={category}
          onChange={setCategory}
          options={[
            { value: null, label: t('recipes.everything') },
            ...CATEGORIES.map((value) => ({ value, label: t(`recipes.category.${value}`) })),
          ]}
        />
      </View>
      {best && isWhole ? (
        <>
          <View style={styles.section}>
            <SectionHeader title={t('recipes.afterToday')} />
          </View>
          <Tile recipe={best} isLarge />
        </>
      ) : null}
      <View style={styles.section}>
        <SectionHeader title={t('recipes.everything')} detail={count(shown.length)} />
      </View>
      <View style={[styles.grid, useLargeText() && styles.stacked]}>
        {shown.map((recipe) => (
          <Tile key={recipe.id} recipe={recipe} />
        ))}
      </View>
      {shown.length === 0 ? (
        <Text variant="subhead" color="textSecondary" align="center" style={styles.nothing}>
          {t('recipes.notFound')}
        </Text>
      ) : null}
    </>
  );
}

/** Przepisy. */
export function RecipesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const hasAny = useRecipes().length > 0;
  const add = () => router.push('/recipes/edit');
  return (
    <ScreenPush
      title={t('modules.recipes.name')}
      backLabel={t('back')}
      {...(hasAny ? { action: { label: t('recipes.add'), onPress: add } } : {})}
    >
      {hasAny ? (
        <View style={styles.list}>
          <All />
        </View>
      ) : (
        <View style={styles.none}>
          <EmptyState
            symbol="fork.knife"
            title={t('recipes.none')}
            description={t('recipes.noneNote')}
          >
            <PrimaryButton label={t('recipes.addFirst')} onPress={add} />
          </EmptyState>
        </View>
      )}
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  none: { marginTop: 60 },
  list: { marginTop: spacing.x12 },
  chips: { marginTop: spacing.x12 },
  section: { marginTop: spacing.x24, marginBottom: spacing.x10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x10 },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap' },
  full: { alignSelf: 'stretch' },
  half: { flexGrow: 1, flexBasis: '46%' },
  tile: { flex: 1, padding: spacing.x16, gap: spacing.x24, overflow: 'hidden', minHeight: 130 },
  glow: { position: 'absolute', right: -60, top: -60, width: 180, height: 160 },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill2,
  },
  texts: { marginTop: 'auto', gap: spacing.x2 },
  nothing: { marginTop: spacing.x24 },
}));
