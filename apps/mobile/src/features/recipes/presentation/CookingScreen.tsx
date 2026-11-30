import { layout, spacing } from '@forma/design';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatClockShort } from '@/platform/format/format';
import {
  makeStyles,
  PrimaryButton,
  ProgressSegments,
  SecondaryButton,
  Text,
  TextButton,
  useLargeText,
} from '@/ui';

import { ingredientsOf, timerOf, type Recipe } from '../domain/recipe';
import { KitchenTimer } from './KitchenTimer';
import { useOpenRecipe } from './RecipeContext';
import { useRecipeTexts } from './useRecipeTexts';

const KEEP_AWAKE = 'cooking';

/** Nobody wants to unlock a phone with flour on their hands. */
function useAwake(): void {
  useEffect(() => {
    const held = activateKeepAwakeAsync(KEEP_AWAKE);
    held.catch(() => undefined);
    // Letting go before it is held would fail, and then leave the screen on for good.
    return () => void held.then(() => deactivateKeepAwake(KEEP_AWAKE)).catch(() => undefined);
  }, []);
}

interface ForStepProps {
  readonly recipe: Recipe;
  readonly step: string;
  readonly servings: number;
}

function ForStep({ recipe, step, servings }: ForStepProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { quantity } = useRecipeTexts();
  const needed = ingredientsOf(step, recipe.ingredients);
  if (needed.length === 0) return null;
  return (
    <View style={styles.needed}>
      <Text variant="footnoteStrong" color="textTertiary" isUppercase>
        {t('recipes.forStep')}
      </Text>
      {needed.map((ingredient) => (
        <Text key={ingredient.name} variant="bodyRow" color="textSecondary">
          {[ingredient.name, quantity(ingredient, recipe.servings, servings)]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      ))}
    </View>
  );
}

/** Rice cooks on while the next step is being read, so every timer lives as long as the screen. */
function Timers({
  steps,
  current,
}: {
  readonly steps: readonly string[];
  readonly current: number;
}) {
  const styles = useStyles();
  return steps.map((step, index) => {
    const seconds = timerOf(step);
    return seconds ? (
      <View key={index} style={index === current ? null : styles.hidden}>
        <KitchenTimer seconds={seconds} note={formatClockShort(seconds)} />
      </View>
    ) : null;
  });
}

function Cooking({ recipe }: { readonly recipe: Recipe }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const { servings = '' } = useLocalSearchParams<{ servings: string }>();
  const { steps } = recipe;
  const [index, setIndex] = useState(0);
  useAwake();
  const nextLabel = useLargeText() ? 'recipes.nextShort' : 'recipes.next';
  const step = steps[index] ?? '';
  const isLast = index >= steps.length - 1;
  const next = () => (isLast ? router.back() : setIndex(index + 1));
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <View style={styles.bar}>
        <TextButton label={t('recipes.end')} onPress={() => router.back()} />
        <Text variant="footnote" color="textTertiary">
          {t('recipes.awake')}
        </Text>
      </View>
      <ProgressSegments
        total={steps.length}
        completed={index}
        accessibilityLabel={t('recipes.stepOf', { step: index + 1, all: steps.length })}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="subheadStrong" color="accent">
          {t('recipes.stepOf', { step: index + 1, all: steps.length })}
        </Text>
        <Text variant="title1" accessibilityLiveRegion="polite" style={styles.step}>
          {step}
        </Text>
        <Timers steps={steps} current={index} />
        <ForStep
          recipe={recipe}
          step={step}
          servings={Number(servings) > 0 ? Number(servings) : recipe.servings}
        />
      </ScrollView>
      <View style={[styles.buttons, { paddingBottom: bottom + spacing.x10 }]}>
        <View style={styles.button}>
          <SecondaryButton
            label={t('back')}
            isDisabled={index === 0}
            onPress={() => setIndex(index - 1)}
          />
        </View>
        <View style={styles.button}>
          <PrimaryButton label={t(isLast ? 'recipes.finish' : nextLabel)} onPress={next} />
        </View>
      </View>
    </View>
  );
}

/** PrzepisGotowanie. */
export function CookingScreen() {
  const recipe = useOpenRecipe();
  return recipe ? <Cooking recipe={recipe} /> : null;
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: layout.screenMargin },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  content: { flexGrow: 1, paddingVertical: spacing.x24 },
  hidden: { display: 'none' },
  step: { marginTop: spacing.x8 },
  needed: { marginTop: spacing.x28, gap: spacing.x6 },
  buttons: { flexDirection: 'row', gap: spacing.x10 },
  button: { flex: 1 },
}));
