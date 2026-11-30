import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSettingsVersion } from '@/features/settings';
import { View } from 'react-native';

import type { ModuleId } from '@/core/domain/ModuleId';
import { useModule, useModules } from '@/composition/modules';
import {
  Card,
  IconSquare,
  makeStyles,
  ScreenPush,
  SettingsGroup,
  Text,
  Toggle,
  Touchable,
  type SymbolName,
} from '@/ui';

const SQUARES = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const SECTIONS = ['during', 'progress', 'body', 'sharing'] as const;

function Presets() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const modules = useModules();
  const all = modules.available();
  const current = modules.currentPreset();
  return (
    <View style={styles.presets}>
      {modules.presets().map((preset) => {
        const count = all.filter(({ presets }) => presets.includes(preset)).length;
        const lit = Math.round((count / all.length) * SQUARES.length);
        const isSelected = preset === current;
        return (
          <Touchable
            key={preset}
            accessibilityLabel={`${t(`settings.preset.${preset}`)}, ${count}`}
            accessibilityState={{ selected: isSelected }}
            scale="card"
            disabled={isSelected}
            onPress={() => router.push({ pathname: '/settings/preset', params: { preset } })}
            style={styles.preset}
          >
            <Card cornerRadius={radius.cardSmall} isSelected={isSelected} style={styles.card}>
              <View style={styles.squares}>
                {SQUARES.map((square) => (
                  <View key={square} style={[styles.square, square < lit && styles.lit]} />
                ))}
              </View>
              <Text variant="subheadStrong">{t(`settings.preset.${preset}`)}</Text>
              <Text variant="caption" color="textSecondary">
                {t('settings.modulesCount', { count })}
              </Text>
            </Card>
          </Touchable>
        );
      })}
    </View>
  );
}

function ModuleRow({ id, icon }: { readonly id: ModuleId; readonly icon: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { isEnabled, setEnabled } = useModule(id);
  const name = t(`modules.${id}.name`);
  const description = t(`modules.${id}.description`);
  return (
    <View style={styles.row}>
      <Touchable
        accessibilityLabel={`${name}, ${description}`}
        scale="card"
        onPress={() => router.push({ pathname: '/settings/module/[id]', params: { id } })}
        style={styles.touch}
      >
        <IconSquare symbol={icon as SymbolName} tone={isEnabled ? 'accent' : 'neutral'} />
        <View style={styles.texts}>
          <Text>{name}</Text>
          <Text variant="footnote" color="textSecondary">
            {description}
          </Text>
        </View>
      </Touchable>
      <Toggle accessibilityLabel={name} isOn={isEnabled} onChange={setEnabled} />
    </View>
  );
}

/** D9 Moduly. Only what is finished is listed: there is no "coming soon". */
export function ModulesScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const modules = useModules();
  useSettingsVersion();
  const all = modules.available();
  const on = all.filter(({ id }) => modules.isActive(id));
  const off = all.filter(({ id }) => !modules.isActive(id));
  return (
    <ScreenPush title={t('settings.modules')} backLabel={t('back')}>
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('settings.modulesLead')}
      </Text>
      <Presets />
      {on.length > 0 ? (
        <SettingsGroup title={t('settings.on')} detail={String(on.length)}>
          {on.map(({ id, icon }) => (
            <ModuleRow key={id} id={id} icon={icon} />
          ))}
        </SettingsGroup>
      ) : null}
      {SECTIONS.map((section) => {
        const modulesOf = off.filter((one) => one.section === section);
        return modulesOf.length > 0 ? (
          <SettingsGroup key={section} title={t(`settings.section.${section}`)}>
            {modulesOf.map(({ id, icon }) => (
              <ModuleRow key={id} id={id} icon={icon} />
            ))}
          </SettingsGroup>
        ) : null;
      })}
      <Text variant="footnote" color="textTertiary" align="center" style={styles.footer}>
        {t('settings.modulesFooter')}
      </Text>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  presets: { flexDirection: 'row', gap: spacing.x10, marginTop: spacing.x14 },
  preset: { flex: 1 },
  card: { padding: spacing.x14, gap: spacing.x4 },
  squares: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x4, width: 50 },
  square: { width: 9, height: 9, borderRadius: 3, backgroundColor: colors.fill2 },
  lit: { backgroundColor: colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.x16 },
  touch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingVertical: spacing.x10,
    paddingLeft: spacing.x16,
    paddingRight: spacing.x8,
  },
  texts: { flex: 1, gap: spacing.x2 },
  footer: { marginTop: spacing.x20 },
}));
