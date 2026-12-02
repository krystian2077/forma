import { layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput } from 'react-native';

import { useToday } from '@/composition/useToday';
import { formatNumber, formatShortDate } from '@/platform/format/format';
import {
  CheckCircle,
  LineChart,
  ListGroup,
  makeStyles,
  PrimaryButton,
  Sheet,
  Text,
  Touchable,
  useHaptics,
  useTheme,
} from '@/ui';

import {
  changeHeight,
  changeWeight,
  startingWeight,
  trendOf,
  trendSeries,
} from '../domain/bodyWeight';
import { Dial } from './Dial';
import { TrendLine, WeighInRow } from './WeighInRow';
import { useBodyWeight, useBodyWeightStore, useProfile, useProfileStore } from './ProfileContext';

const GRAMS = 1000;
const MM_IN_CM = 10;
const SHOWN_DAYS = 30;
const SHOWN = 30;
const LONGEST_NAME = 40;
const TEN = 10;

export function NameSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const store = useProfileStore();
  const [name, setName] = useState(useProfile()?.name ?? '');
  const save = () => {
    store.change({ name });
    router.back();
  };
  return (
    <Sheet title={t('me.name')} closeLabel={t('close')} onClose={() => router.back()}>
      <TextInput
        accessibilityLabel={t('me.name')}
        autoCapitalize="words"
        autoCorrect={false}
        autoFocus
        keyboardAppearance={scheme}
        maxLength={LONGEST_NAME}
        placeholder={t('me.noName')}
        placeholderTextColor={colors.textTertiary}
        returnKeyType="done"
        value={name}
        onChangeText={setName}
        onSubmitEditing={save}
        style={styles.input}
      />
      <PrimaryButton label={t('plan.save')} onPress={save} />
    </Sheet>
  );
}

export function HeightSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const store = useProfileStore();
  const [height, setHeight] = useState(useProfile()?.heightMm ?? null);
  const shown = changeHeight(height, 0);
  const save = () => {
    store.change({ heightMm: shown });
    router.back();
  };
  return (
    <Sheet title={t('me.height')} closeLabel={t('close')} onClose={() => router.back()}>
      <Dial
        value={String(shown / MM_IN_CM)}
        unit={t('me.cm')}
        steps={[
          { label: t('me.byTenCm'), text: '10', by: TEN },
          { label: t('me.byOneCm'), text: '1', by: 1 },
        ]}
        onChange={(by) => setHeight(changeHeight(height, by))}
      />
      <PrimaryButton label={t('plan.save')} onPress={save} />
    </Sheet>
  );
}

const GOALS = ['strength', 'physique', 'fitness'] as const;

export function GoalSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useProfileStore();
  const goal = useProfile()?.goal ?? null;
  return (
    <Sheet title={t('me.goal')} closeLabel={t('close')} onClose={() => router.back()}>
      <ListGroup>
        {GOALS.map((one) => (
          <Touchable
            key={one}
            accessibilityRole="radio"
            accessibilityLabel={t(`me.goals.${one}`)}
            accessibilityState={{ checked: one === goal }}
            feedback="selection"
            scale="card"
            onPress={() => {
              store.change({ goal: one });
              router.back();
            }}
            style={styles.goal}
          >
            <Text style={styles.grow}>{t(`me.goals.${one}`)}</Text>
            <CheckCircle isChecked={one === goal} />
          </Touchable>
        ))}
      </ListGroup>
    </Sheet>
  );
}

/** D2 WagaEdycja. */
export function WeightSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const haptics = useHaptics();
  const today = useToday();
  const store = useBodyWeightStore();
  const all = useBodyWeight();
  const [grams, setGrams] = useState(() => startingWeight(all));
  const from = today.plusDays(-SHOWN_DAYS).toString();
  const recent = all.filter(({ date }) => date >= from).slice(-SHOWN);
  const save = () => {
    store.save(today.toString(), grams);
    haptics.setSaved();
    router.back();
  };
  const [first] = recent;
  const last = recent.at(-1);
  const trend = all.length > 2 ? trendOf(all) : null;
  return (
    <Sheet title={t('me.weight')} closeLabel={t('close')} onClose={() => router.back()}>
      <Dial
        value={formatNumber(grams / GRAMS)}
        unit={t('workout.grid.kg')}
        steps={[
          { label: t('me.byKg'), text: '1', by: TEN },
          { label: t('me.byHundredG'), text: '0,1', by: 1 },
        ]}
        onChange={(by) => setGrams(changeWeight(grams, by))}
      />
      {first && last && recent.length > 1 ? (
        <LineChart
          values={recent.map((one) => one.grams)}
          trend={trendSeries(all).slice(-recent.length)}
          describe={(index) => {
            const one = recent[index];
            return one
              ? `${formatNumber(one.grams / GRAMS)} kg · ${formatShortDate(one.date)}`
              : '';
          }}
          labels={[formatShortDate(first.date), formatShortDate(last.date)]}
          accessibilityLabel={t('me.weightChart')}
        />
      ) : null}
      {trend === null ? null : (
        <TrendLine text={t('me.trend', { kg: formatNumber(trend / GRAMS) })} />
      )}
      <PrimaryButton label={t('plan.save')} isQuiet onPress={save} />
      <WeighInRow />
    </Sheet>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  input: {
    minHeight: 52,
    color: colors.text,
    fontSize: 17,
    paddingHorizontal: spacing.x14,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  goal: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.rowMinHeight,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x10,
  },
  grow: { flex: 1 },
}));
