import { layout, spacing } from '@forma/design';
import { View } from 'react-native';

import { AccentSurface } from './AccentSurface';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

const MOST_SCALE = 1.35;
const HEIGHT = 34;

interface EditBarProps {
  readonly title: string;
  readonly restore: string;
  readonly done: string;
  readonly onRestore: () => void;
  readonly onDone: () => void;
}

/** The top of a screen where every change counts at once. */
export function EditBar({ title, restore, done, onRestore, onDone }: EditBarProps) {
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Touchable accessibilityLabel={restore} hitSlop={12} onPress={onRestore}>
        <Text color="accent" maxFontSizeMultiplier={MOST_SCALE}>
          {restore}
        </Text>
      </Touchable>
      <Text
        variant="bodyRowStrong"
        align="center"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={MOST_SCALE}
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </Text>
      <Touchable accessibilityLabel={done} hitSlop={5} onPress={onDone}>
        <AccentSurface cornerRadius={HEIGHT / 2} sheen="none" style={styles.done}>
          <Text variant="subheadStrong" color="onAccent" maxFontSizeMultiplier={MOST_SCALE}>
            {done}
          </Text>
        </AccentSurface>
      </Touchable>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.x12,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: layout.screenMargin,
  },
  title: { flexShrink: 1 },
  done: { minHeight: HEIGHT, paddingHorizontal: spacing.x14, justifyContent: 'center' },
}));
