import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, ScreenPush, SettingsGroup, Text } from '@/ui';

import { FlagRow, RestStepper } from './SettingRows';

/** D4. Hints join with Session 10, pounds and the kind of a new exercise with Session 9. */
export function TrainingSettingsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <ScreenPush title={t('settings.training')} backLabel={t('back')}>
      <SettingsGroup title={t('settings.start')}>
        <FlagRow id="keepAwake" settingKey="training.keepAwake" />
      </SettingsGroup>
      <SettingsGroup title={t('settings.sets')}>
        <FlagRow id="warmupSets" settingKey="training.warmupSets" />
        <FlagRow id="firstSetFromLast" settingKey="training.firstSetFromLast" />
      </SettingsGroup>
      <View style={styles.rest}>
        <RestStepper />
        <Text variant="footnote" color="textTertiary">
          {t('settings.restNote')}
        </Text>
      </View>
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({ rest: { marginTop: spacing.x20, gap: spacing.x8 } }));
