import { layout, settingsIconColors, spacing } from '@forma/design';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ModuleId } from '@/core/domain/ModuleId';
import { useSetting } from '@/features/settings';
import { useModule, useModules } from '@/composition/modules';
import {
  IconSquare,
  ListRow,
  makeStyles,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  SecondaryButton,
  Segmented,
  SettingsGroup,
  SettingsSectionLabel,
  Text,
  type SymbolName,
} from '@/ui';

import { FlagRow, RestNotificationRow, RestStepper } from './SettingRows';

const CHOICES = {
  plates: { key: 'plates.bar', values: ['20', '15', '10'] },
  estimatedMax: { key: 'estimatedMax.formula', values: ['epley', 'brzycki'] },
} as const;

function Choice({ id }: { readonly id: keyof typeof CHOICES }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { key, values } = CHOICES[id];
  const [value, setValue] = useSetting(key);
  return (
    <View style={styles.own}>
      <SettingsSectionLabel title={t(`settings.choice.${id}`)} />
      <Segmented<string>
        accessibilityLabel={t(`settings.choice.${id}`)}
        value={value}
        onChange={(next) => setValue(next as typeof value)}
        options={values.map((one) => ({ value: one, label: t(`settings.choiceOf.${one}`) }))}
      />
    </View>
  );
}

/** Settings that belong to a module; they are of no use while it is off. */
function Own({ id }: { readonly id: ModuleId }) {
  const { t } = useTranslation();
  const styles = useStyles();
  if (id === 'restTimer') {
    return (
      <View style={styles.own}>
        <RestStepper />
        <SettingsGroup title={t('settings.moduleSettings')}>
          <RestNotificationRow />
          <FlagRow id="restEnd" settingKey="haptics.restEnd" />
        </SettingsGroup>
      </View>
    );
  }
  if (id === 'plates' || id === 'estimatedMax') return <Choice id={id} />;
  if (id === 'records') {
    return (
      <SettingsGroup title={t('settings.moduleSettings')}>
        <FlagRow id="recordEffect" settingKey="motion.recordEffect" />
        <FlagRow id="record" settingKey="haptics.record" />
      </SettingsGroup>
    );
  }
  if (id === 'healthWeight') {
    return (
      <View>
        <SettingsGroup title={t('settings.moduleSettings')}>
          <FlagRow id="saveWorkouts" settingKey="health.saveWorkouts" />
        </SettingsGroup>
        <Text variant="footnote" color="textTertiary" style={styles.footnote}>
          {t('settings.healthNote')}
        </Text>
      </View>
    );
  }
  if (id === 'quickRepeat') {
    return (
      <SettingsGroup title={t('settings.moduleSettings')}>
        <FlagRow id="firstSetFromLast" settingKey="training.firstSetFromLast" />
      </SettingsGroup>
    );
  }
  return null;
}

const PLACES: Readonly<Partial<Record<ModuleId, readonly (keyof typeof PLACE_ICONS)[]>>> = {
  quickRepeat: ['workout'],
  machineSetting: ['workout'],
  restTimer: ['workout'],
  records: ['summary', 'history'],
  balance: ['history'],
  smartPlan: ['plan'],
  supplements: ['tab'],
  recipes: ['me'],
  plates: ['workout'],
  supersets: ['workout'],
  estimatedMax: ['history'],
  workoutNote: ['summary', 'history'],
  monthSummary: ['history'],
  healthWeight: ['me'],
};

const PLACE_ICONS = {
  workout: { symbol: 'play.fill', color: settingsIconColors.start },
  summary: { symbol: 'slider.horizontal.3', color: settingsIconColors.summary },
  history: { symbol: 'chart.xyaxis.line', color: settingsIconColors.account },
  me: { symbol: 'person.fill', color: settingsIconColors.account },
  tab: { symbol: 'pills.fill', color: settingsIconColors.modules },
  plan: { symbol: 'list.bullet.rectangle', color: settingsIconColors.modules },
} as const;

function Content({ id, icon }: { readonly id: ModuleId; readonly icon: string }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { isEnabled, setEnabled } = useModule(id);
  return (
    <ScreenPush
      title={t(`modules.${id}.name`)}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          {isEnabled ? (
            <SecondaryButton label={t('settings.turnOff')} onPress={() => setEnabled(false)} />
          ) : (
            <PrimaryButton label={t('settings.turnOn')} onPress={() => setEnabled(true)} />
          )}
          <Text variant="footnote" color="textTertiary" align="center">
            {t('settings.moduleNote')}
          </Text>
        </ScreenFooter>
      }
    >
      <View style={styles.head}>
        <IconSquare symbol={icon as SymbolName} size={56} />
        <Text variant="subhead" color="textSecondary" style={styles.grow}>
          {t(`modules.${id}.description`)}
        </Text>
      </View>
      <SettingsGroup title={t('settings.where')}>
        {(PLACES[id] ?? []).map((place) => (
          <ListRow
            key={place}
            title={t(`settings.place.${place}`)}
            icon={<IconSquare {...PLACE_ICONS[place]} />}
          />
        ))}
      </SettingsGroup>
      {isEnabled ? <Own id={id} /> : null}
    </ScreenPush>
  );
}

/** ModulSzczegoly. */
export function ModuleScreen() {
  const { t } = useTranslation();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const found = useModules()
    .available()
    .find((one) => one.id === id);
  return found ? (
    <Content id={found.id} icon={found.icon} />
  ) : (
    <ScreenPush title={t('settings.modules')} backLabel={t('back')}>
      {null}
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    marginTop: spacing.x14,
  },
  grow: { flex: 1 },
  own: { marginTop: spacing.x20 },
  footnote: { marginTop: spacing.x8, paddingHorizontal: layout.settingsLabelInset },
}));
