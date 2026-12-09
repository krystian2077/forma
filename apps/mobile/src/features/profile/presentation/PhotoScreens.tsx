import { radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { LocalDate } from '@/core/domain/LocalDate';
import { formatLongDate, formatShortDate } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';
import {
  CircleButton,
  EmptyState,
  makeStyles,
  ScreenPush,
  Segmented,
  Text,
  TextButton,
} from '@/ui';

import { pairToCompare, POSES, stepPhoto, type BodyPhoto, type Pose } from '../domain/bodyPhoto';
import { usePoseOptions } from './PhotoSheets';
import { useBodyPhotos, useBodyPhotoStore } from './ProfileContext';

const STEP = 32;

const longDate = (date: string): string => {
  const parsed = LocalDate.parse(date);
  return parsed.ok ? formatLongDate(parsed.value) : date;
};

/** One photo, big: its pose can change, and it can go. */
export function PhotoScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useBodyPhotoStore();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const photo = useBodyPhotos().find((one) => one.id === id);
  const poses = usePoseOptions();
  // Gone while open: the sheet that removed it goes back to Ciało on its own.
  if (!photo) return null;
  return (
    <ScreenPush title={longDate(photo.date)} backLabel={t('back')}>
      <Image
        source={{ uri: photo.uri }}
        style={styles.large}
        resizeMode="cover"
        accessibilityLabel={t('physique.photoLabel', {
          date: formatShortDate(photo.date),
          pose: t(`physique.pose.${photo.pose}`),
        })}
      />
      <Segmented
        accessibilityLabel={t('physique.poseLabel')}
        options={poses}
        value={photo.pose}
        onChange={(pose) => store.setPose(photo.id, pose)}
      />
      <TextButton
        label={t('physique.removePhoto')}
        isDestructive
        onPress={() => router.push({ pathname: '/me/remove-photo', params: { id: photo.id } })}
        style={styles.remove}
      />
    </ScreenPush>
  );
}

interface SideProps {
  readonly photo: BodyPhoto;
  readonly label: string;
  readonly onChange: (photo: BodyPhoto) => void;
}

/** One half of the comparison, with arrows to the photos of the same pose around it. */
function Side({ photo, label, onChange }: SideProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const photos = useBodyPhotos();
  const [earlier, later] = [stepPhoto(photos, photo.id, -1), stepPhoto(photos, photo.id, 1)];
  return (
    <View style={styles.side}>
      <Text variant="captionCaps" color="textSecondary">
        {label}
      </Text>
      <Image source={{ uri: photo.uri }} style={styles.half} resizeMode="cover" />
      <View style={styles.steps}>
        {earlier ? (
          <CircleButton
            symbol="chevron.left"
            diameter={STEP}
            accessibilityLabel={t('physique.earlier')}
            onPress={() => onChange(earlier)}
          />
        ) : (
          <View style={styles.stepGap} />
        )}
        <Text variant="footnoteStrong">{formatShortDate(photo.date)}</Text>
        {later ? (
          <CircleButton
            symbol="chevron.right"
            diameter={STEP}
            accessibilityLabel={t('physique.later')}
            onPress={() => onChange(later)}
          />
        ) : (
          <View style={styles.stepGap} />
        )}
      </View>
    </View>
  );
}

const daysBetween = (before: BodyPhoto, after: BodyPhoto): number => {
  const [from, to] = [LocalDate.parse(before.date), LocalDate.parse(after.date)];
  return from.ok && to.ok ? Math.abs(from.value.daysUntil(to.value)) : 0;
};

interface Chosen {
  readonly before?: BodyPhoto;
  readonly after?: BodyPhoto;
}

/** What the person chose in this pose, else the first and the latest photo of it. */
function shownPair(photos: readonly BodyPhoto[], pose: Pose, chosen: Chosen): Chosen {
  const pair = pairToCompare(photos, pose);
  // A chosen photo may have been removed or moved to another pose meanwhile.
  const still = (photo: BodyPhoto | undefined) =>
    photo && photo.pose === pose && photos.includes(photo) ? photo : undefined;
  const before = still(chosen.before) ?? pair?.before;
  const after = still(chosen.after) ?? pair?.after;
  return { ...(before ? { before } : {}), ...(after ? { after } : {}) };
}

/** Porównanie: the first and the latest photo of a pose side by side, each can be changed. */
export function CompareScreen() {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  const photos = useBodyPhotos();
  const [pose, setPose] = useState<Pose>(() => firstPoseToCompare(photos) ?? 'front');
  const [chosen, setChosen] = useState<Chosen>({});
  const { before, after } = shownPair(photos, pose, chosen);
  const days = before && after ? daysBetween(before, after) : 0;
  return (
    <ScreenPush title={t('physique.compareTitle')} backLabel={t('back')}>
      <Segmented
        accessibilityLabel={t('physique.poseLabel')}
        options={usePoseOptions()}
        value={pose}
        onChange={setPose}
      />
      {before && after ? (
        <>
          <View style={styles.pair}>
            <Side
              photo={before}
              label={t('physique.earlier')}
              onChange={(photo) => setChosen({ ...chosen, before: photo })}
            />
            <Side
              photo={after}
              label={t('physique.later')}
              onChange={(photo) => setChosen({ ...chosen, after: photo })}
            />
          </View>
          <Text variant="footnote" color="textSecondary" align="center">
            {t(`physique.apart.${pluralForm(days, i18n.language)}`, { count: days })}
          </Text>
        </>
      ) : (
        <EmptyState
          symbol="rectangle.split.2x1"
          emphasis="quiet"
          title={t('physique.needTwo')}
          description={t('physique.tip')}
        />
      )}
    </ScreenPush>
  );
}

/** Opens on the first pose that has something to compare. */
const firstPoseToCompare = (photos: readonly BodyPhoto[]): Pose | null =>
  POSES.find((one) => pairToCompare(photos, one)) ?? null;

const useStyles = makeStyles(() => ({
  large: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    marginBottom: spacing.x16,
  },
  remove: { marginTop: spacing.x16 },
  pair: { flexDirection: 'row', gap: spacing.x10, marginVertical: spacing.x16 },
  side: { flex: 1, gap: spacing.x8, alignItems: 'center' },
  half: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: radius.photo,
    borderCurve: 'continuous',
  },
  steps: { flexDirection: 'row', alignItems: 'center', gap: spacing.x8 },
  stepGap: { width: STEP, height: STEP },
}));
