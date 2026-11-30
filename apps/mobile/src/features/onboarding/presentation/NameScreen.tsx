import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput } from 'react-native';

import { useProfile, useProfileStore } from '@/features/profile';
import { Card, makeStyles, PrimaryButton, Text, useTheme } from '@/ui';

import { OnboardingScreen } from './OnboardingScreen';

const LONGEST_NAME = 40;

/** OnbImie. Height, weight and the goal wait in Ja: nothing here has to be filled in. */
export function NameScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const store = useProfileStore();
  const known = useProfile()?.name ?? '';
  const [name, setName] = useState(known);
  const next = () => {
    store.change({ name });
    router.push('/onboarding/color');
  };
  return (
    <OnboardingScreen
      step={1}
      title={t('onboarding.nameTitle')}
      lead={t(known ? 'onboarding.nameLead' : 'onboarding.nameLeadUnknown')}
      footer={<PrimaryButton label={t('onboarding.next')} onPress={next} />}
    >
      <Card cornerRadius={radius.card} style={styles.card}>
        <Text variant="captionStrong" color="textTertiary" isUppercase>
          {t('me.name')}
        </Text>
        <TextInput
          accessibilityLabel={t('me.name')}
          autoCapitalize="words"
          autoComplete="given-name"
          autoCorrect={false}
          keyboardAppearance={scheme}
          maxLength={LONGEST_NAME}
          placeholder={t('me.noName')}
          placeholderTextColor={colors.textTertiary}
          returnKeyType="next"
          value={name}
          onChangeText={setName}
          onSubmitEditing={next}
          style={styles.input}
        />
      </Card>
    </OnboardingScreen>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: { paddingHorizontal: spacing.x16, paddingVertical: spacing.x14, gap: spacing.x4 },
  input: { color: colors.text, fontSize: 20, fontWeight: '600', padding: 0 },
}));
