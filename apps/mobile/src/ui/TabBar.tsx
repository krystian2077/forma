import { effects, layout, radius, size, spacing, tabIconSelectScale } from '@forma/design';
import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutRectangle } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { useSpring } from './motion/useSpring';
import { Symbol, type SymbolName } from './Symbol';
import { Text } from './Text';
import { dropShadow, topHighlight } from './theme/css';
import { makeStyles } from './theme/makeStyles';
import { useTheme } from './theme/ThemeProvider';
import { Touchable } from './Touchable';

export interface TabBarItem {
  readonly key: string;
  readonly label: string;
  readonly symbol: SymbolName;
}

const SMALLEST_WIDTH = 375;

interface TabBarProps {
  readonly items: readonly TabBarItem[];
  readonly activeKey: string;
  readonly onSelect: (key: string) => void;
  /** Development entry to the component gallery; absent in production. */
  readonly onLongPress?: () => void;
}

/** Floating glass bar. Knows nothing about navigation, so a module can add a fourth tab. */
export function TabBar({ items, activeKey, onSelect, onLongPress }: TabBarProps) {
  const styles = useStyles();
  const { scheme } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  // Four names in larger letters would not fit between the edges.
  const isTight = items.length > 3 && (fontScale > 1 || width < SMALLEST_WIDTH);
  const [frames, setFrames] = useState<Readonly<Record<string, LayoutRectangle>>>({});
  return (
    <View pointerEvents="box-none" style={styles.dock}>
      <View pointerEvents="none" style={styles.fade} />
      <Animated.View
        accessibilityRole="tablist"
        layout={LinearTransition.springify()}
        style={styles.bar}
      >
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
          <BlurView tint={scheme} intensity={effects.blur.tabBar} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.tint]} />
        </View>
        <ActiveHighlight frame={frames[activeKey]} />
        {items.map((item) => (
          <Animated.View
            key={item.key}
            entering={FadeIn}
            exiting={FadeOut}
            layout={LinearTransition.springify()}
            onLayout={({ nativeEvent }) =>
              setFrames((current) => ({ ...current, [item.key]: nativeEvent.layout }))
            }
          >
            <Tab
              item={item}
              isActive={item.key === activeKey}
              onSelect={onSelect}
              onLongPress={onLongPress}
              isTight={isTight}
            />
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
}

function ActiveHighlight({ frame }: { readonly frame: LayoutRectangle | undefined }) {
  const styles = useStyles();
  const springTo = useSpring();
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  useEffect(() => {
    if (!frame) return;
    // The first measurement places the highlight; only later changes travel.
    const isFirst = width.get() === 0;
    x.set(isFirst ? frame.x : springTo(frame.x));
    width.set(isFirst ? frame.width : springTo(frame.width));
  }, [frame, x, width, springTo]);
  const position = useAnimatedStyle(() => ({
    width: width.get(),
    transform: [{ translateX: x.get() }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.highlight, position]} />;
}

interface TabProps {
  readonly item: TabBarItem;
  readonly isActive: boolean;
  readonly onSelect: (key: string) => void;
  readonly onLongPress: (() => void) | undefined;
  readonly isTight: boolean;
}

function Tab({ item, isActive, onSelect, onLongPress, isTight }: TabProps) {
  const styles = useStyles();
  const springTo = useSpring();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!isActive) return;
    scale.set(tabIconSelectScale);
    scale.set(springTo(1));
  }, [isActive, scale, springTo]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const color = isActive ? 'accent' : 'tabBarInactive';
  return (
    <Touchable
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: isActive }}
      feedback="selection"
      scale="none"
      onPress={() => onSelect(item.key)}
      onLongPress={onLongPress}
      style={isTight ? styles.tight : styles.tab}
    >
      <Animated.View style={iconStyle}>
        <Symbol name={item.symbol} size={size.tabIcon} color={color} weight="medium" />
      </Animated.View>
      <Text variant="micro" color={color} maxFontSizeMultiplier={1.2}>
        {item.label}
      </Text>
    </Touchable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: layout.tabBarFadeHeight,
    backgroundImage: `linear-gradient(180deg, ${colors.bgTransparent} 0%, ${colors.bgFade} ${effects.tabBarFade.at * 100}%, ${colors.bg} 100%)`,
  },
  bar: {
    marginBottom: layout.tabBarBottom,
    flexDirection: 'row',
    gap: spacing.x4,
    padding: spacing.x6,
    borderRadius: radius.tabBar,
    borderCurve: 'continuous',
    boxShadow: dropShadow(effects.tabBarShadow, colors.tabBarShadow),
  },
  clip: { overflow: 'hidden', borderRadius: radius.tabBar, borderCurve: 'continuous' },
  // The edge belongs to the top layer: on the container the blur would paint over it.
  tint: {
    backgroundColor: colors.tabBar,
    borderRadius: radius.tabBar,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.tabBarBorder,
    boxShadow: topHighlight(colors.tabBarHighlight),
  },
  highlight: {
    position: 'absolute',
    left: 0,
    top: spacing.x6,
    bottom: spacing.x6,
    borderRadius: radius.tabBarItem,
    borderCurve: 'continuous',
    backgroundColor: colors.tabBarActive,
  },
  tab: {
    alignItems: 'center',
    gap: 3,
    paddingVertical: spacing.x8,
    paddingHorizontal: spacing.x20,
  },
  tight: {
    alignItems: 'center',
    gap: 3,
    paddingVertical: spacing.x8,
    paddingHorizontal: spacing.x10,
  },
}));
