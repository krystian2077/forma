import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from './CircleButton';
import { LargeTitle } from './Headers';
import { screenGlow } from './theme/css';
import { makeStyles } from './theme/makeStyles';

interface ScreenBodyProps {
  readonly top: number;
  readonly bottom: number;
  readonly hasGlow?: boolean;
  readonly children: ReactNode;
}

function ScreenBody({ top, bottom, hasGlow = true, children }: ScreenBodyProps) {
  const styles = useStyles();
  return (
    <View style={styles.screen}>
      {hasGlow ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glow]} />
      ) : null}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

interface ScreenTabProps {
  readonly title: string;
  readonly eyebrow?: string;
  readonly hasGlow?: boolean;
  readonly children: ReactNode;
}

export function ScreenTab({ title, eyebrow, hasGlow = true, children }: ScreenTabProps) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  return (
    <ScreenBody
      top={top + layout.tabScreenTopInset}
      bottom={layout.tabScreenBottomPadding}
      hasGlow={hasGlow}
    >
      <View style={styles.tabTitle}>
        <LargeTitle title={title} {...(eyebrow ? { eyebrow } : {})} />
      </View>
      {children}
    </ScreenBody>
  );
}

interface ScreenPushProps {
  readonly title: string;
  readonly backLabel: string;
  readonly children: ReactNode;
}

export function ScreenPush({ title, backLabel, children }: ScreenPushProps) {
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScreenBody top={top + layout.pushScreenTopInset} bottom={bottom + spacing.x34}>
      <View style={styles.back}>
        <BackButton accessibilityLabel={backLabel} onPress={() => router.back()} />
      </View>
      <View style={styles.pushTitle}>
        <LargeTitle title={title} />
      </View>
      {children}
    </ScreenBody>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  glow: { backgroundImage: screenGlow(colors.accentGlow) },
  content: { paddingHorizontal: layout.screenMargin },
  tabTitle: { paddingTop: spacing.x8 },
  back: { flexDirection: 'row' },
  pushTitle: { marginTop: spacing.x6 },
}));
