import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from './CircleButton';
import { LargeTitle } from './Headers';
import { screenGlow } from './theme/css';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

interface ScreenBodyProps {
  readonly top: number;
  readonly bottom: number;
  readonly hasGlow?: boolean;
  /** Stays at the bottom while the content scrolls. */
  readonly footer?: ReactNode;
  readonly children: ReactNode;
}

function ScreenBody({ top, bottom, hasGlow = true, footer, children }: ScreenBodyProps) {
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
      {footer}
    </View>
  );
}

interface ScreenTabProps {
  readonly title: string;
  readonly eyebrow?: string;
  readonly hasGlow?: boolean;
  /** Beside the title. */
  readonly action?: ReactNode;
  readonly children: ReactNode;
}

export function ScreenTab(props: ScreenTabProps) {
  const { title, eyebrow, hasGlow = true, action, children } = props;
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  return (
    <ScreenBody
      top={top + layout.tabScreenTopInset}
      bottom={layout.tabScreenBottomPadding}
      hasGlow={hasGlow}
    >
      <View style={styles.tabTitle}>
        <View style={styles.grow}>
          <LargeTitle title={title} {...(eyebrow ? { eyebrow } : {})} />
        </View>
        {action}
      </View>
      {children}
    </ScreenBody>
  );
}

interface ScreenPushProps {
  readonly title: string;
  readonly backLabel: string;
  /** In the top right corner. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
  readonly footer?: ReactNode;
  readonly children: ReactNode;
}

export function ScreenPush({ title, backLabel, action, footer, children }: ScreenPushProps) {
  const styles = useStyles();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScreenBody
      top={top + layout.pushScreenTopInset}
      bottom={(footer ? spacing.x20 : bottom) + spacing.x34}
      footer={footer}
    >
      <View style={styles.back}>
        <BackButton accessibilityLabel={backLabel} onPress={() => router.back()} />
        {action ? (
          <Touchable
            accessibilityLabel={action.label}
            hitSlop={layout.minTouchTarget / 4}
            onPress={action.onPress}
          >
            <Text variant="bodyRowStrong" color="accent">
              {action.label}
            </Text>
          </Touchable>
        ) : null}
      </View>
      <View style={styles.pushTitle}>
        <LargeTitle title={title} />
      </View>
      {children}
    </ScreenBody>
  );
}

/** Buttons below a scrolling screen. */
export function ScreenFooter({ children }: { readonly children: ReactNode }) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: Math.max(bottom, spacing.x20) }]}>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  glow: { backgroundImage: screenGlow(colors.accentGlow) },
  content: { paddingHorizontal: layout.screenMargin },
  tabTitle: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.x8,
    paddingRight: spacing.x4,
  },
  grow: { flex: 1 },
  footer: {
    paddingHorizontal: layout.screenMargin,
    paddingTop: spacing.x10,
    gap: spacing.x10,
    backgroundColor: colors.bg,
  },
  back: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pushTitle: { marginTop: spacing.x6 },
}));
