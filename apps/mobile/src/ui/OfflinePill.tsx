import { enterOffset, radius, size, spacing } from '@forma/design';
import Animated, { FadeInUp, FadeOutUp, FadeIn, FadeOut } from 'react-native-reanimated';

import { Glass } from './Glass';
import { useMotion } from './motion/MotionProvider';
import { useAnnouncement } from './useAnnouncement';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

interface OfflinePillProps {
  readonly isVisible: boolean;
  readonly label: string;
}

const ICON = 12;
const SLIDE = enterOffset + 2;

const TRANSITIONS = {
  full: {
    entering: FadeInUp.springify().withInitialValues({
      opacity: 0,
      transform: [{ translateY: -SLIDE }],
    }),
    exiting: FadeOutUp,
  },
  calm: { entering: FadeIn, exiting: FadeOut },
  none: {},
};

/** docs/10 #17. Says that nothing is lost; asks for nothing. */
export function OfflinePill({ isVisible, label }: OfflinePillProps) {
  const styles = useStyles();
  const motion = useMotion();
  useAnnouncement(isVisible ? label : null);
  if (!isVisible) return null;
  return (
    <Animated.View {...TRANSITIONS[motion]} style={styles.place}>
      <Glass cornerRadius={radius.segment} style={styles.pill}>
        <Symbol name="wifi.slash" size={ICON} color="textOnCardDim" />
        <Text variant="captionStrong" color="textOnCardDim" style={styles.label}>
          {label}
        </Text>
      </Glass>
    </Animated.View>
  );
}

const useStyles = makeStyles(() => ({
  place: { alignSelf: 'center', marginTop: spacing.x10 },
  pill: {
    minHeight: size.offlinePill,
    paddingHorizontal: spacing.x12,
    paddingVertical: spacing.x4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x6,
  },
  label: { flexShrink: 1 },
}));
