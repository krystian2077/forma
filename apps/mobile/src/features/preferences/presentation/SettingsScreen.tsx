import { settingsIconColors, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReminders } from '@/features/reminders';
import { useSetting } from '@/features/settings';
import { View } from 'react-native';

import { useModules } from '@/composition/modules';
import { APP_VERSION } from '@/platform/config/version';
import {
  Card,
  IconSquare,
  ListRow,
  makeStyles,
  ScreenPush,
  SearchField,
  SettingsGroup,
  Text,
  TextButton,
  Touchable,
  type SymbolName,
} from '@/ui';

import { SearchResults } from './SearchResults';
import { FlagRow, minutesText } from './SettingRows';

interface TileProps {
  readonly title: string;
  readonly detail: string;
  readonly symbol: SymbolName;
  readonly color: string | null;
  readonly onPress: () => void;
}

function Tile({ title, detail, symbol, color, onPress }: TileProps) {
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={`${title}, ${detail}`}
      scale="card"
      onPress={onPress}
      style={styles.half}
    >
      <Card style={styles.card}>
        <IconSquare symbol={symbol} size={36} color={color} />
        <View>
          <Text variant="subheadStrong">{title}</Text>
          <Text variant="caption" color="textSecondary">
            {detail}
          </Text>
        </View>
      </Card>
    </Touchable>
  );
}

function Tiles() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const modules = useModules();
  const [accent] = useSetting('appearance.accent');
  const [mode] = useSetting('appearance.mode');
  const [animations] = useSetting('motion.animations');
  const all = modules.available();
  const on = all.filter(({ id }) => modules.isActive(id)).length;
  return (
    <View style={styles.tiles}>
      <Tile
        title={t('settings.modules')}
        detail={t('settings.modulesOn', { on, all: all.length })}
        symbol="square.grid.2x2"
        color={settingsIconColors.modules}
        onPress={() => router.push('/settings/modules')}
      />
      <Tile
        title={t('settings.appearance')}
        detail={`${t(`accent.${accent}`)} · ${t(`settings.mode.${mode}`).toLowerCase()}`}
        symbol="circle.lefthalf.filled"
        color={settingsIconColors.appearance}
        onPress={() => router.push('/settings/appearance')}
      />
      <Tile
        title={t('settings.motion')}
        detail={t(`settings.animations.${animations}`)}
        symbol="waveform.path"
        color={settingsIconColors.haptics}
        onPress={() => router.push('/settings/motion')}
      />
    </View>
  );
}

function Everything() {
  const { t } = useTranslation();
  const router = useRouter();
  const [rest] = useSetting('training.restDefault');
  const on = useReminders().filter(({ isEnabled }) => isEnabled).length;
  return (
    <>
      <SettingsGroup title={t('settings.frequent')}>
        <FlagRow
          id="keepAwake"
          settingKey="training.keepAwake"
          symbol="iphone"
          color={settingsIconColors.keepAwake}
        />
        <ListRow
          title={t('settings.item.restDefault.title')}
          icon={<IconSquare symbol="timer" color={settingsIconColors.rest} />}
          value={minutesText(rest)}
          onPress={() => router.push('/settings/training')}
        />
      </SettingsGroup>
      <SettingsGroup title={t('settings.all')}>
        <ListRow
          title={t('settings.training')}
          subtitle={t('settings.trainingDetail')}
          icon={<IconSquare symbol="play.fill" color={settingsIconColors.start} />}
          onPress={() => router.push('/settings/training')}
        />
        <ListRow
          title={t('settings.summary')}
          subtitle={t('settings.summaryDetail')}
          icon={<IconSquare symbol="slider.horizontal.3" color={settingsIconColors.summary} />}
          onPress={() => router.push('/workout/customize')}
        />
        <ListRow
          title={t('reminders.title')}
          subtitle={on > 0 ? t('reminders.on', { count: on }) : t('reminders.none')}
          icon={<IconSquare symbol="bell.fill" color={settingsIconColors.reminders} />}
          onPress={() => router.push('/settings/reminders')}
        />
        <ListRow
          title={t('settings.account')}
          subtitle={t('settings.accountDetail')}
          icon={<IconSquare symbol="icloud.fill" color={settingsIconColors.account} />}
          onPress={() => router.push('/settings/account')}
        />
        <ListRow
          title={t('settings.help')}
          subtitle={t('settings.helpDetail')}
          icon={<IconSquare symbol="questionmark" color={settingsIconColors.help} />}
          onPress={() => router.push('/settings/help')}
        />
      </SettingsGroup>
    </>
  );
}

/** D3. Only what already does something: no row leads nowhere. */
export function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const [text, setText] = useState('');
  return (
    <ScreenPush title={t('settings.title')} backLabel={t('back')}>
      <View style={styles.search}>
        <SearchField
          placeholder={t('settings.search')}
          clearLabel={t('library.clear')}
          value={text}
          onChange={setText}
        />
      </View>
      {text.trim() ? (
        <SearchResults query={text} />
      ) : (
        <>
          <Tiles />
          <Everything />
          <TextButton
            label={t('settings.reset')}
            onPress={() => router.push('/settings/reset')}
            style={styles.reset}
          />
          <Text variant="footnote" color="textTertiary" align="center">
            {t('settings.resetNote')}
          </Text>
          <Text variant="footnote" color="textTertiary" align="center" style={styles.version}>
            {t('settings.version', { version: APP_VERSION })}
          </Text>
        </>
      )}
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  search: { marginTop: spacing.x12 },
  tiles: { flexDirection: 'row', gap: spacing.x10, marginTop: spacing.x14 },
  half: { flex: 1 },
  card: { flex: 1, padding: spacing.x12, gap: spacing.x10 },
  reset: { marginTop: spacing.x14 },
  version: { marginTop: spacing.x14 },
}));
