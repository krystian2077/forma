import { spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import {
  makeStyles,
  Note,
  PrimaryButton,
  SecondaryButton,
  Segmented,
  Sheet,
  Text,
  TextButton,
  useHaptics,
} from '@/ui';

import type { Added, PhotoSource } from '../application/BodyPhotoStore';
import { POSES, type Pose } from '../domain/bodyPhoto';
import { useBodyPhotoStore } from './ProfileContext';

export function usePoseOptions() {
  const { t } = useTranslation();
  return POSES.map((value) => ({ value, label: t(`physique.pose.${value}`) }));
}

/** Only what the person has to do something about stays on the sheet. */
function Outcome({ added }: { readonly added: Added | null }) {
  const { t } = useTranslation();
  if (added === 'denied') {
    return (
      <>
        <Note tone="warning" text={t('physique.denied')} />
        <TextButton
          label={t('physique.openSettings')}
          onPress={() => void Linking.openSettings()}
        />
      </>
    );
  }
  return added === 'failed' ? <Note tone="warning" text={t('physique.failed')} /> : null;
}

/** Dodaj zdjęcie: the pose first, then the camera or the library. */
export function AddPhotoSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const photos = useBodyPhotoStore();
  const [pose, setPose] = useState<Pose>('front');
  const [added, setAdded] = useState<Added | null>(null);
  const [isBusy, setBusy] = useState(false);
  const add = async (source: PhotoSource) => {
    setBusy(true);
    const outcome = await photos.add(source, pose);
    setBusy(false);
    setAdded(outcome);
    if (outcome !== 'added') return;
    haptics.success();
    router.back();
  };
  return (
    <Sheet title={t('physique.addTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Segmented
        accessibilityLabel={t('physique.poseLabel')}
        options={usePoseOptions()}
        value={pose}
        onChange={setPose}
      />
      <Text variant="footnote" color="textSecondary" style={styles.tip}>
        {t('physique.tip')}
      </Text>
      <PrimaryButton
        label={t('physique.camera')}
        symbol="camera"
        isDisabled={isBusy}
        isQuiet
        onPress={() => void add('camera')}
      />
      <SecondaryButton
        label={t('physique.library')}
        symbol="photo.on.rectangle"
        isDisabled={isBusy}
        onPress={() => void add('library')}
      />
      <Outcome added={added} />
    </Sheet>
  );
}

/** Usunąć zdjęcie? The file goes with it. */
export function RemovePhotoSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const photos = useBodyPhotoStore();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const remove = () => {
    router.dismissTo('/me/body');
    photos.remove(id);
  };
  return (
    <Sheet title={t('physique.removeTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="paragraph" color="textSecondary" style={styles.tip}>
        {t('physique.removeNote')}
      </Text>
      <TextButton label={t('physique.removePhoto')} isDestructive onPress={remove} />
      <SecondaryButton label={t('physique.keep')} onPress={() => router.back()} />
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  tip: { marginVertical: spacing.x8 },
}));
