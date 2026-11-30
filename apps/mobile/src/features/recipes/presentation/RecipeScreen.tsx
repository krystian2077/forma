import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { TilesOf } from '@/features/history';
import {
  Card,
  CheckCircle,
  makeStyles,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  SettingsSectionLabel,
  Stepper,
  Text,
  Touchable,
} from '@/ui';

import type { Ingredient, Recipe } from '../domain/recipe';
import { useOpenRecipe } from './RecipeContext';
import { useRecipeTexts } from './useRecipeTexts';

const MOST_SERVINGS = 20;

function Macros({ recipe: { kcal, protein, carbs, fat } }: { readonly recipe: Recipe }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const all = [
    { label: t('recipes.macro.kcal'), value: kcal, unit: 'kcal' },
    { label: t('recipes.macro.protein'), value: protein, unit: 'g' },
    { label: t('recipes.macro.carbs'), value: carbs, unit: 'g' },
    { label: t('recipes.macro.fat'), value: fat, unit: 'g' },
  ];
  const tiles = all.flatMap(({ value, ...tile }) =>
    value === null ? [] : [{ ...tile, value: String(value) }],
  );
  if (tiles.length === 0) return null;
  const rows = [tiles.slice(0, 2), tiles.slice(2)].filter((row) => row.length > 0);
  return (
    <View style={styles.macros}>
      {rows.map((row) => (
        <TilesOf key={row[0]?.label} tiles={row} />
      ))}
    </View>
  );
}

interface LineProps {
  readonly ingredient: Ingredient;
  readonly quantity: string;
}

/** Ticked off while it is being taken out of a cupboard; nothing to remember afterwards. */
function Line({ ingredient: { name }, quantity }: LineProps) {
  const styles = useStyles();
  const [isTaken, setTaken] = useState(false);
  return (
    <Touchable
      accessibilityRole="checkbox"
      accessibilityLabel={[name, quantity].filter(Boolean).join(', ')}
      accessibilityState={{ checked: isTaken }}
      feedback="selection"
      scale="none"
      onPress={() => setTaken(!isTaken)}
      style={styles.line}
    >
      <CheckCircle isChecked={isTaken} />
      <Text variant="bodyRow" color={isTaken ? 'textTertiary' : 'text'} style={styles.grow}>
        {name}
      </Text>
      <Text variant="callout" color="textSecondary">
        {quantity}
      </Text>
    </Touchable>
  );
}

function Content({ recipe }: { readonly recipe: Recipe }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { about, quantity } = useRecipeTexts();
  const { id, title, ingredients, steps, servings } = recipe;
  // Until somebody changes it, the number of the recipe, also after it was corrected.
  const [chosen, setCount] = useState<number | null>(null);
  const count = chosen ?? servings;
  const cook = () =>
    router.push({ pathname: '/recipes/cook', params: { id, servings: String(count) } });
  return (
    <ScreenPush
      title={title}
      backLabel={t('back')}
      action={{
        label: t('history.edit'),
        onPress: () => router.push({ pathname: '/recipes/edit', params: { id } }),
      }}
      {...(steps.length > 0
        ? {
            footer: (
              <ScreenFooter>
                <PrimaryButton label={t('recipes.cook')} symbol="play.fill" onPress={cook} />
              </ScreenFooter>
            ),
          }
        : {})}
    >
      <Text variant="subhead" color="textSecondary" style={styles.about}>
        {about(recipe)}
      </Text>
      <Macros recipe={recipe} />
      {ingredients.length > 0 ? (
        <View style={styles.part}>
          <SettingsSectionLabel title={t('recipes.ingredients')} />
          <Stepper
            label={t('recipes.portions')}
            value={String(count)}
            labels={{ less: t('plan.less'), more: t('plan.more') }}
            onChange={(by) => setCount(Math.min(MOST_SERVINGS, Math.max(1, count + by)))}
          />
          <Card style={styles.card}>
            {ingredients.map((ingredient, index) => (
              <Line
                key={index}
                ingredient={ingredient}
                quantity={quantity(ingredient, servings, count)}
              />
            ))}
          </Card>
        </View>
      ) : null}
      {steps.length > 0 ? (
        <View style={styles.part}>
          <SettingsSectionLabel title={t('recipes.steps')} />
          {steps.map((step, index) => (
            <View key={index} accessible style={styles.step}>
              <Text variant="title3" color="accent">
                {String(index + 1)}
              </Text>
              <Text variant="paragraph" color="textBody2" style={styles.grow}>
                {step}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScreenPush>
  );
}

/** PrzepisSzczegoly. */
export function RecipeScreen() {
  const recipe = useOpenRecipe();
  return recipe ? <Content recipe={recipe} /> : null;
}

const useStyles = makeStyles(() => ({
  about: { marginTop: spacing.x4 },
  macros: { marginTop: spacing.x16, gap: spacing.x10 },
  part: { marginTop: spacing.x24, gap: spacing.x10 },
  card: { paddingVertical: spacing.x4 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    minHeight: 52,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x8,
  },
  grow: { flex: 1, minWidth: 0 },
  step: { flexDirection: 'row', gap: spacing.x14, paddingVertical: spacing.x4 },
}));
