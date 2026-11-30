import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, makeStyles, ProgressSegments, ScreenFooter, Text } from '@/ui';

const ALL = [1, 2, 3] as const;
const STEPS = ALL.length;

interface OnboardingScreenProps {
  readonly step: 1 | 2 | 3;
  readonly title: string;
  readonly lead: string;
  readonly footer: ReactNode;
  readonly children: ReactNode;
}

export function OnboardingScreen({ step, title, lead, footer, children }: OnboardingScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const text = `${step}/${STEPS}`;
  return (
    <View style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: top + layout.pushScreenTopInset }]}
      >
        <View style={styles.bar}>
          {step > 1 ? (
            <BackButton accessibilityLabel={t('back')} onPress={() => router.back()} />
          ) : null}
          <View style={styles.progress}>
            <ProgressSegments
              total={STEPS}
              completed={step}
              states={ALL.map((one) => (one <= step ? 'done' : 'open'))}
              accessibilityLabel={t('onboarding.step', { step, all: STEPS })}
            />
          </View>
          <Text variant="footnoteStrong" color="textSecondary" accessibilityElementsHidden>
            {text}
          </Text>
        </View>
        <Text variant="largeTitle" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="subhead" color="textSecondary">
          {lead}
        </Text>
        <View style={styles.body}>{children}</View>
      </ScrollView>
      <ScreenFooter>{footer}</ScreenFooter>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, gap: spacing.x8 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    minHeight: layout.minTouchTarget,
    marginBottom: spacing.x20,
  },
  progress: { flex: 1 },
  body: { marginTop: spacing.x16, gap: spacing.x12 },
}));
