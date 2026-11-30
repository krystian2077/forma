import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { Muscle } from '@/core/domain/Muscle';
import { FOCUSES, PLACES, TIMES, type Focus, type Place } from '@/features/library';
import {
  Card,
  ExerciseThumb,
  makeStyles,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  Segmented,
  Text,
  TextButton,
  Touchable,
} from '@/ui';

const MUSCLES: Readonly<Record<Focus, readonly Muscle[]>> = {
  full: ['quads', 'glutes', 'chest'],
  legs: ['glutes', 'hamstrings'],
  upper: ['lats', 'shoulders_rear'],
  back: ['lats', 'upper_back', 'traps'],
  push: ['chest', 'shoulders_front'],
  arms: ['biceps', 'abs'],
};

interface FocusesProps {
  readonly value: Focus;
  readonly onChange: (focus: Focus) => void;
}

function Focuses({ value, onChange }: FocusesProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.grid}>
      {FOCUSES.map((focus) => (
        <Touchable
          key={focus}
          accessibilityRole="radio"
          accessibilityLabel={t(`quick.focus.${focus}`)}
          accessibilityState={{ checked: focus === value }}
          feedback="selection"
          scale="card"
          onPress={() => onChange(focus)}
          style={styles.cell}
        >
          <Card isSelected={focus === value} style={styles.tile}>
            <ExerciseThumb main={MUSCLES[focus]} helping={[]} />
            <Text variant="subheadStrong" style={styles.grow}>
              {t(`quick.focus.${focus}`)}
            </Text>
          </Card>
        </Touchable>
      ))}
    </View>
  );
}

const NO_LIMIT = 'none';

/** OnbSzybki: a workout for right now, without any plan. */
export function QuickScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const [focus, setFocus] = useState<Focus>('full');
  const [place, setPlace] = useState<Place>('gym');
  const [time, setTime] = useState<string>('45');
  return (
    <ScreenPush
      title={t('quick.title')}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          <PrimaryButton
            label={t('quick.show')}
            onPress={() =>
              router.push({ pathname: '/start/workout', params: { focus, place, time } })
            }
          />
          <TextButton label={t('quick.byMyself')} onPress={() => router.push('/start/workout')} />
        </ScreenFooter>
      }
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('quick.lead')}
      </Text>
      <Focuses value={focus} onChange={setFocus} />
      <Text variant="footnoteStrong" color="textSecondary" isUppercase style={styles.label}>
        {t('quick.where')}
      </Text>
      <Segmented
        accessibilityLabel={t('quick.where')}
        value={place}
        onChange={setPlace}
        options={PLACES.map((value) => ({ value, label: t(`quick.place.${value}`) }))}
      />
      <Text variant="footnoteStrong" color="textSecondary" isUppercase style={styles.label}>
        {t('quick.howLong')}
      </Text>
      <Segmented
        accessibilityLabel={t('quick.howLong')}
        value={time}
        onChange={setTime}
        options={TIMES.map((minutes) => ({
          value: minutes === null ? NO_LIMIT : String(minutes),
          label: minutes === null ? t('quick.noLimit') : t('plan.minutes', { count: minutes }),
        }))}
      />
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x10, marginTop: spacing.x16 },
  cell: { flexGrow: 1, flexBasis: '46%' },
  tile: { flexDirection: 'row', alignItems: 'center', gap: spacing.x10, padding: spacing.x12 },
  grow: { flex: 1 },
  label: { marginTop: spacing.x20, marginBottom: spacing.x8, marginHorizontal: spacing.x4 },
}));
