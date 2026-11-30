import { spacing } from '@forma/design';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LAST_STEP } from '@/composition/Arrival';
import { useProfileStore } from '@/features/profile';
import {
  Card,
  CheckCircle,
  IconSquare,
  makeStyles,
  PrimaryButton,
  Text,
  TextButton,
  Touchable,
  type SymbolName,
} from '@/ui';

import { OnboardingScreen } from './OnboardingScreen';

interface Way {
  readonly id: 'own' | 'program' | 'now';
  readonly symbol: SymbolName;
  readonly href: Href;
}

const WAYS: readonly Way[] = [
  { id: 'own', symbol: 'pencil', href: '/plan/own' },
  { id: 'program', symbol: 'list.bullet.rectangle', href: '/programs' },
  { id: 'now', symbol: 'play.fill', href: '/start/quick' },
];

/** OnbPlan. The questions end here: the way one chooses leads on from the main screen. */
export function StartScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useProfileStore();
  const [chosen, setChosen] = useState<Way['id']>('program');
  const finish = (href: Href | null) => {
    store.change({ onboardingStep: LAST_STEP });
    // The screens of the app exist only after the next render.
    if (href) setTimeout(() => router.push(href), 0);
  };
  return (
    <OnboardingScreen
      step={3}
      title={t('onboarding.startTitle')}
      lead={t('onboarding.startLead')}
      footer={
        <>
          <PrimaryButton
            label={t('onboarding.next')}
            onPress={() => finish(WAYS.find(({ id }) => id === chosen)?.href ?? null)}
          />
          <TextButton label={t('onboarding.later')} onPress={() => finish(null)} />
        </>
      }
    >
      {WAYS.map(({ id, symbol }) => (
        <Touchable
          key={id}
          accessibilityRole="radio"
          accessibilityLabel={`${t(`onboarding.way.${id}.title`)}, ${t(`onboarding.way.${id}.detail`)}`}
          accessibilityState={{ checked: id === chosen }}
          feedback="selection"
          scale="card"
          onPress={() => setChosen(id)}
        >
          <Card isSelected={id === chosen} style={styles.way}>
            <IconSquare symbol={symbol} size={42} tone="tint" />
            <View style={styles.texts}>
              <Text variant="body">{t(`onboarding.way.${id}.title`)}</Text>
              <Text variant="footnote" color="textSecondary">
                {t(`onboarding.way.${id}.detail`)}
              </Text>
            </View>
            <CheckCircle isChecked={id === chosen} />
          </Card>
        </Touchable>
      ))}
    </OnboardingScreen>
  );
}

const useStyles = makeStyles(() => ({
  way: { flexDirection: 'row', alignItems: 'center', gap: spacing.x14, padding: spacing.x16 },
  texts: { flex: 1, gap: spacing.x4 },
}));
