import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { useSetting } from '@/features/settings';
import { View } from 'react-native';

import { useModule } from '@/composition/modules';
import { makeStyles, ScreenPush, SectionHeader, Segmented, SettingsGroup, Text } from '@/ui';

import { FlagRow } from './SettingRows';

/** D7. Sounds join when there are any. */
export function MotionScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const [animations, setAnimations] = useSetting('motion.animations');
  const { isEnabled: hasRecords } = useModule('records');
  const { isEnabled: hasTimer } = useModule('restTimer');
  return (
    <ScreenPush title={t('settings.motion')} backLabel={t('back')}>
      <SettingsGroup title={t('settings.haptics')}>
        <FlagRow id="setSaved" settingKey="haptics.setSaved" />
        {hasRecords ? <FlagRow id="record" settingKey="haptics.record" /> : null}
        {hasTimer ? <FlagRow id="restEnd" settingKey="haptics.restEnd" /> : null}
        <FlagRow id="workoutEnd" settingKey="haptics.workoutEnd" />
      </SettingsGroup>
      <View style={styles.animations}>
        <SectionHeader title={t('settings.item.animations.title')} />
        <Segmented
          accessibilityLabel={t('settings.item.animations.title')}
          value={animations}
          onChange={setAnimations}
          options={[
            { value: 'full', label: t('settings.animations.full') },
            { value: 'calm', label: t('settings.animations.calm') },
            { value: 'none', label: t('settings.animations.none') },
          ]}
        />
        <Text variant="footnote" color="textTertiary">
          {t('settings.reduceMotionNote')}
        </Text>
      </View>
      {hasRecords ? (
        <SettingsGroup title={t('settings.record')}>
          <FlagRow id="recordEffect" settingKey="motion.recordEffect" />
        </SettingsGroup>
      ) : null}
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({ animations: { marginTop: spacing.x22, gap: spacing.x10 } }));
