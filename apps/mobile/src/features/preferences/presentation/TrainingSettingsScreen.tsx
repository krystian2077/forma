import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, ScreenPush, SettingsGroup, Text } from '@/ui';

import { FlagRow, RestStepper } from './SettingRows';

/** D4. */
export function TrainingSettingsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <ScreenPush title={t('settings.training')} backLabel={t('back')}>
      <SettingsGroup title={t('settings.start')}>
        <FlagRow id="keepAwake" settingKey="training.keepAwake" />
        <FlagRow id="liveActivity" settingKey="training.liveActivity" />
      </SettingsGroup>
      <SettingsGroup title={t('settings.sets')}>
        <FlagRow id="warmupSets" settingKey="training.warmupSets" />
        <FlagRow id="firstSetFromLast" settingKey="training.firstSetFromLast" />
        <FlagRow id="reserve" settingKey="training.reserve" />
        <FlagRow id="nudge" settingKey="training.nudge" />
        <FlagRow id="lastResult" settingKey="training.lastResultAtSet" />
      </SettingsGroup>
      <SettingsGroup title={t('settings.hints')}>
        <FlagRow id="returnAfterBreak" settingKey="hints.returnAfterBreak" />
        <FlagRow id="missedDay" settingKey="hints.missedDay" />
        <FlagRow id="exerciseChart" settingKey="hints.exerciseChart" />
        <FlagRow id="dayLine" settingKey="home.line" />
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
