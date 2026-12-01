import { spacing } from '@forma/design';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { APP_VERSION } from '@/platform/config/version';
import { ListRow, makeStyles, ScreenPush, SettingsGroup, Text, Touchable } from '@/ui';

const QUESTIONS = ['offline', 'fields', 'swap', 'correct', 'move'] as const;

function Question({ id }: { readonly id: (typeof QUESTIONS)[number] }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [isOpen, setOpen] = useState(false);
  return (
    <View style={styles.question}>
      <Touchable
        accessibilityLabel={t(`help.${id}.question`)}
        accessibilityState={{ expanded: isOpen }}
        feedback="selection"
        scale="card"
        onPress={() => setOpen(!isOpen)}
      >
        <Text>{t(`help.${id}.question`)}</Text>
      </Touchable>
      {isOpen ? (
        <Text variant="subhead" color="textSecondary">
          {t(`help.${id}.answer`)}
        </Text>
      ) : null}
    </View>
  );
}

/** D14 Pomoc. TODO(krystian): an address to write to, the privacy policy and the terms. */
export function HelpScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <ScreenPush title={t('settings.help')} backLabel={t('back')}>
      <SettingsGroup title={t('help.frequent')}>
        {QUESTIONS.map((id) => (
          <Question key={id} id={id} />
        ))}
      </SettingsGroup>
      <SettingsGroup title={t('help.about')}>
        <ListRow title={t('help.version')} value={APP_VERSION} />
        <ListRow title={t('help.library')} subtitle={t('help.libraryDetail')} />
        <ListRow title={t('help.anatomy')} subtitle={t('help.anatomyDetail')} />
      </SettingsGroup>
      <Text variant="footnote" color="textTertiary" align="center" style={styles.footer}>
        {t('help.free')}
      </Text>
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  question: { paddingHorizontal: spacing.x16, paddingVertical: spacing.x14, gap: spacing.x8 },
  footer: { marginTop: spacing.x20 },
}));
