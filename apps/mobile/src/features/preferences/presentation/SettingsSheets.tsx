import { spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/features/settings';

import type { ModuleId } from '@/core/domain/ModuleId';
import { useModules } from '@/composition/modules';
import { makeStyles, PrimaryButton, SecondaryButton, Sheet, Text, useHaptics } from '@/ui';

type Preset = 'simple' | 'gym' | 'all';

function useNames() {
  const { t } = useTranslation();
  return (ids: readonly ModuleId[]) => ids.map((id) => t(`modules.${id}.name`)).join(', ');
}

/** Says what a preset would change, before it does. */
export function PresetSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const modules = useModules();
  const names = useNames();
  const { preset = 'simple' } = useLocalSearchParams<{ preset: Preset }>();
  const { on, off } = modules.changesOf(preset);
  const apply = () => {
    modules.applyPreset(preset);
    haptics.setSaved();
    router.back();
  };
  return (
    <Sheet
      title={t(`settings.preset.${preset}`)}
      closeLabel={t('close')}
      onClose={() => router.back()}
    >
      {on.length > 0 ? (
        <Text variant="paragraph" color="textSecondary">
          {t('settings.willTurnOn', { names: names(on) })}
        </Text>
      ) : null}
      {off.length > 0 ? (
        <Text variant="paragraph" color="textSecondary" style={styles.note}>
          {t('settings.willTurnOff', { names: names(off) })}
        </Text>
      ) : null}
      <PrimaryButton label={t('settings.applyPreset')} isQuiet onPress={apply} />
    </Sheet>
  );
}

/** "Przywróć prosty układ": modules of the simple preset and the summary as it was at first. */
export function ResetSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const modules = useModules();
  const settings = useSettings();
  const reset = () => {
    modules.applyPreset('simple');
    settings.set('summary.sections', '');
    settings.set('summary.repsInfo', true);
    haptics.setSaved();
    router.back();
  };
  return (
    <Sheet title={t('settings.resetTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="paragraph" color="textSecondary" style={styles.note}>
        {t('settings.resetDetail')}
      </Text>
      <PrimaryButton label={t('settings.reset')} isQuiet onPress={reset} />
      <SecondaryButton label={t('workout.keep')} onPress={() => router.back()} />
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({ note: { marginBottom: spacing.x8 } }));
