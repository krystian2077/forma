import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import { formatNumber, formatShortDate, formatStoredDayMonth } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';
import {
  Card,
  FittedChart,
  makeStyles,
  ScreenPush,
  SecondaryButton,
  SectionHeader,
  Symbol,
  Text,
  Touchable,
} from '@/ui';

import { pairToCompare, POSES, type BodyPhoto } from '../domain/bodyPhoto';
import { recentChange } from '../domain/bodyWeight';
import { useBodyPhotos, useBodyWeight } from './ProfileContext';

const GRAMS = 1000;
const NBSP = ' ';
const WEEK = 7;
const SHORTEST_IN_WEEKS = 14;
const CHART = { width: 140, height: 44 } as const;
const COLUMNS = 3;
const FIGURE = 34;
const ADD = 'add';

/** Rows of three: equal tiles without measuring the screen. */
const rowsOf = (ids: readonly string[]): string[][] =>
  Array.from({ length: Math.ceil(ids.length / COLUMNS) }, (_, row) =>
    ids.slice(row * COLUMNS, (row + 1) * COLUMNS),
  );

function useChangeText() {
  const { t, i18n } = useTranslation();
  return (grams: number, days: number): string => {
    const sign = grams > 0 ? '+' : grams < 0 ? '−' : '';
    const change = `${sign}${formatNumber(Math.abs(grams) / GRAMS, { maxDecimals: 1 })}${NBSP}kg`;
    const inWeeks = days >= SHORTEST_IN_WEEKS;
    const count = inWeeks ? Math.round(days / WEEK) : days;
    const form = pluralForm(count, i18n.language);
    return t(inWeeks ? `physique.inWeeks.${form}` : `physique.inDays.${form}`, { change, count });
  };
}

/** Waga · 30 listopada, 61,4 kg and the line of the last weeks (C5). */
function WeightCard() {
  const { t } = useTranslation();
  const styles = useStyles();
  const measurements = useBodyWeight();
  const changeText = useChangeText();
  const last = measurements.at(-1);
  if (!last) {
    return (
      <Card style={styles.weight}>
        <Text variant="footnote" color="textSecondary">
          {t('physique.weightTitle')}
        </Text>
        <Text variant="bodyRowStrong">{t('physique.noWeight')}</Text>
      </Card>
    );
  }
  const value = `${formatNumber(last.grams / GRAMS, { maxDecimals: 1 })}`;
  const change = recentChange(measurements);
  const recent = measurements.slice(-WEEK * 2).map(({ grams }) => grams);
  return (
    <Card style={styles.weight}>
      <Text variant="footnote" color="textSecondary">
        {t('physique.weight', { date: formatStoredDayMonth(last.date) })}
      </Text>
      <View style={styles.weightRow}>
        <Text variant="largeTitle" accessibilityLabel={`${value}${NBSP}kg`}>
          {value}
          <Text variant="bodyRowStrong" color="textSecondary">
            {`${NBSP}kg`}
          </Text>
        </Text>
        {recent.length > 1 ? (
          <View style={styles.chart}>
            <FittedChart values={recent} height={CHART.height} accessibilityLabel={value} />
          </View>
        ) : null}
      </View>
      {change ? (
        <Text variant="calloutStrong" color="accent">
          {changeText(change.grams, change.days)}
        </Text>
      ) : null}
    </Card>
  );
}

function PhotoTile({ photo }: { readonly photo: BodyPhoto }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const date = formatShortDate(photo.date);
  return (
    <Touchable
      accessibilityRole="imagebutton"
      accessibilityLabel={t('physique.photoLabel', {
        date,
        pose: t(`physique.pose.${photo.pose}`),
      })}
      onPress={() => router.push({ pathname: '/me/photo/[id]', params: { id: photo.id } })}
      scale="card"
      style={styles.tile}
    >
      <Image source={{ uri: photo.uri }} style={styles.image} resizeMode="cover" />
      <View style={styles.date}>
        <Text variant="micro">{date}</Text>
      </View>
    </Touchable>
  );
}

function AddTile() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={t('physique.addTitle')}
      onPress={() => router.push('/me/add-photo')}
      scale="card"
      style={[styles.tile, styles.add]}
    >
      <Symbol name="person.crop.rectangle.badge.plus" size={FIGURE} color="textQuaternary" />
      <Text variant="micro" color="textTertiary">
        {t('physique.add')}
      </Text>
    </Touchable>
  );
}

function Photos() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const photos = useBodyPhotos();
  const canCompare = POSES.some((pose) => pairToCompare(photos, pose) !== null);
  const count = photos.length;
  return (
    <>
      <View style={styles.header}>
        <SectionHeader
          title={t('physique.photos')}
          {...(count > 0
            ? { detail: t(`physique.count.${pluralForm(count, i18n.language)}`, { count }) }
            : {})}
        />
      </View>
      <View style={styles.grid}>
        {rowsOf([...photos.map(({ id }) => id), ADD]).map((row) => (
          <View key={row.join()} style={styles.row}>
            {row.map((id) => {
              const photo = photos.find((one) => one.id === id);
              return photo ? <PhotoTile key={id} photo={photo} /> : <AddTile key={id} />;
            })}
            {Array.from({ length: COLUMNS - row.length }, (_, gap) => (
              <View key={`gap-${gap}`} style={styles.gap} />
            ))}
          </View>
        ))}
      </View>
      {canCompare ? (
        <SecondaryButton
          label={t('physique.compare')}
          symbol="rectangle.split.2x1"
          onPress={() => router.push('/me/compare')}
          style={styles.compare}
        />
      ) : null}
      <Card cornerRadius={radius.photo} style={styles.private}>
        <Symbol name="lock" size={18} color="textSecondary" />
        <Text variant="callout" color="textBody2" style={styles.privateText}>
          {t('physique.private')}
        </Text>
      </Card>
    </>
  );
}

/** C5 Pomiary: the weight and the photos of the body, which never leave this iPhone. */
export function BodyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  return (
    <ScreenPush title={t('physique.title')} backLabel={t('back')}>
      <WeightCard />
      <SecondaryButton
        label={t('physique.addWeight')}
        symbol="plus"
        onPress={() => router.push('/me/weight')}
        style={styles.addWeight}
      />
      <Photos />
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  weight: { padding: spacing.x18, gap: spacing.x6 },
  weightRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  chart: { width: CHART.width },
  addWeight: { marginTop: spacing.x10 },
  header: { marginTop: spacing.x22 },
  grid: { gap: spacing.x8, marginTop: spacing.x10 },
  row: { flexDirection: 'row', gap: spacing.x8 },
  gap: { flex: 1 },
  tile: {
    flex: 1,
    aspectRatio: 3 / 4,
    borderRadius: radius.photo,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.fill1,
  },
  image: StyleSheet.absoluteFill,
  // On the sheet color, so the date reads on any photo, in both themes.
  date: {
    position: 'absolute',
    bottom: spacing.x8,
    alignSelf: 'center',
    paddingHorizontal: spacing.x8,
    paddingVertical: spacing.x2,
    borderRadius: radius.icon26,
    backgroundColor: colors.sheet,
  },
  add: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.x10,
    gap: spacing.x4,
  },
  compare: { marginTop: spacing.x12 },
  private: {
    marginTop: spacing.x12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
    paddingVertical: spacing.x12,
    paddingHorizontal: spacing.x14,
  },
  privateText: { flex: 1 },
}));
