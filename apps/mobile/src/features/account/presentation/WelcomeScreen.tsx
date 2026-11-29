import { effects, layout, radius, size, spacing } from '@forma/design';
import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from 'expo-apple-authentication';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AccentSurface,
  Appear,
  Glow,
  makeStyles,
  Symbol,
  Text,
  useAnnouncement,
  useTheme,
  type SymbolName,
} from '@/ui';

import { useEnter } from './AccountContext';

// The mockup measures from the edges of the screen: 90 from the top, 40 from the bottom.
const TOP = 90;
const BOTTOM_BEYOND_INSET = 6;
const LOGO_ICON = 48;
const BENEFIT_ICON = 18;
const GLOW_SIZE = 380;
const GLOW_BLUR = 90;

const BENEFITS = [
  { key: 'plan', symbol: 'list.bullet.rectangle' },
  { key: 'focus', symbol: 'minus' },
  { key: 'progress', symbol: 'chart.xyaxis.line' },
] as const satisfies readonly { key: string; symbol: SymbolName }[];

type Failure = 'offline' | 'failed' | null;

function Brand() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.brand}>
      <AccentSurface
        cornerRadius={radius.appIcon}
        sheen="strong"
        shadow={effects.appIconShadow}
        style={styles.logo}
      >
        <Symbol name="dumbbell.fill" size={LOGO_ICON} color="onAccent" />
      </AccentSurface>
      <View style={styles.name}>
        <Text variant="display" accessibilityRole="header">
          {'Forma'}
        </Text>
        <Text variant="lead" color="textSecondary" align="center">
          {t('welcome.tagline')}
        </Text>
      </View>
    </View>
  );
}

function Benefit({ name, symbol }: { name: 'plan' | 'focus' | 'progress'; symbol: SymbolName }) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.benefit} accessible>
      <View style={styles.tile}>
        <Symbol name={symbol} size={BENEFIT_ICON} color="accent" />
      </View>
      <View style={styles.benefitText}>
        <Text variant="bodyRowStrong">{t(`welcome.${name}.title`)}</Text>
        <Text variant="detail" color="textSecondary">
          {t(`welcome.${name}.description`)}
        </Text>
      </View>
    </View>
  );
}

function SignIn() {
  const { t } = useTranslation();
  const { scheme } = useTheme();
  const styles = useStyles();
  const enter = useEnter();
  const [failure, setFailure] = useState<Failure>(null);

  const press = async (): Promise<void> => {
    setFailure(null);
    const error = await enter();
    // Closing the sheet of Apple is an answer, not a mistake.
    if (!error || error === 'Cancelled') return;
    setFailure(error === 'Offline' ? 'offline' : 'failed');
  };

  useAnnouncement(failure && t(`welcome.${failure}`));
  const note = failure ? t(`welcome.${failure}`) : t('welcome.footnote');
  return (
    <View style={styles.signIn}>
      <AppleAuthenticationButton
        buttonType={AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={
          scheme === 'dark'
            ? AppleAuthenticationButtonStyle.WHITE
            : AppleAuthenticationButtonStyle.BLACK
        }
        cornerRadius={radius.button}
        onPress={() => void press()}
        style={styles.apple}
      />
      <Animated.View key={note} entering={FadeIn}>
        <Text variant="footnote" color={failure ? 'textBody2' : 'textTertiary'} align="center">
          {note}
        </Text>
      </Animated.View>
    </View>
  );
}

/** Powitanie. The sentence about the terms joins in Session 8, with the terms (D-25). */
export function WelcomeScreen() {
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Glow opacity={effects.glow.medium} style={styles.glow} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(TOP, top), paddingBottom: bottom + BOTTOM_BEYOND_INSET },
        ]}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Appear>
            <Brand />
          </Appear>
          <View style={styles.benefits}>
            {BENEFITS.map(({ key, symbol }, index) => (
              <Appear key={key} index={index + 1}>
                <Benefit name={key} symbol={symbol} />
              </Appear>
            ))}
          </View>
        </View>
        <Appear index={BENEFITS.length + 1}>
          <SignIn />
        </Appear>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  // A blurred square spreads beyond its edges, so the gradient that stands for it is larger.
  glow: {
    position: 'absolute',
    alignSelf: 'center',
    top: -80 - GLOW_BLUR,
    width: GLOW_SIZE + 2 * GLOW_BLUR,
    height: GLOW_SIZE + 2 * GLOW_BLUR,
  },
  content: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: layout.screenMargin },
  brand: { alignItems: 'center', gap: spacing.x18 },
  logo: {
    width: size.appIcon,
    height: size.appIcon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { alignItems: 'center', gap: spacing.x18 },
  benefits: { marginTop: 48, gap: spacing.x22, paddingHorizontal: spacing.x8 },
  benefit: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.x14 },
  tile: {
    width: 36,
    height: 36,
    borderRadius: radius.segmentSmall,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1, gap: spacing.x2 },
  signIn: { marginTop: spacing.x24, gap: spacing.x12 },
  apple: { height: size.primaryButton },
}));
