import { layout, radius, size, spacing, type Theme } from '@forma/design';
import type { NativeStackNavigationOptions } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from './CircleButton';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';

/** Stack options of every sheet: the system draws the sheet, gesture and scrim. */
export const sheetOptions = ({ colors }: Theme): NativeStackNavigationOptions => ({
  presentation: 'formSheet',
  headerShown: false,
  sheetAllowedDetents: [0.5, 1],
  sheetCornerRadius: radius.sheet,
  sheetGrabberVisible: false,
  contentStyle: { backgroundColor: colors.sheet },
});

/** For a question or a few actions: half a screen would be mostly empty. */
export const shortSheetOptions = (theme: Theme): NativeStackNavigationOptions => ({
  ...sheetOptions(theme),
  sheetAllowedDetents: [0.36, 1],
});

interface SheetProps {
  readonly title: string;
  readonly closeLabel: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function Sheet({ title, closeLabel, onClose, children }: SheetProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  return (
    // formSheet supports exactly two native views: a header that is not flattened, and the list.
    <>
      <View collapsable={false}>
        <View accessibilityElementsHidden style={styles.handle} />
        <View style={styles.header}>
          <Text variant="title3" accessibilityRole="header">
            {title}
          </Text>
          <CloseButton accessibilityLabel={closeLabel} onPress={onClose} />
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x20 }]}>
        {children}
      </ScrollView>
    </>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  handle: {
    alignSelf: 'center',
    marginTop: spacing.x10,
    width: size.handleWidth,
    height: size.handleHeight,
    borderRadius: size.handleHeight / 2,
    backgroundColor: colors.sheetHandle,
  },
  header: {
    minHeight: layout.minTouchTarget,
    marginTop: spacing.x6,
    paddingHorizontal: spacing.x16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: { paddingHorizontal: spacing.x16, paddingTop: spacing.x8, gap: spacing.x10 },
}));
