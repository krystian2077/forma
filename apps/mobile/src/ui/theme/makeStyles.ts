import type { Theme } from '@forma/design';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useTheme } from './ThemeProvider';

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/** Styles built once per theme and shared by every instance of the component. */
export function makeStyles<T extends NamedStyles>(factory: (theme: Theme) => T): () => T {
  const cache = new WeakMap<Theme, T>();
  return function useStyles() {
    const theme = useTheme();
    const cached = cache.get(theme);
    if (cached) return cached;
    const styles = StyleSheet.create(factory(theme)) as T;
    cache.set(theme, styles);
    return styles;
  };
}
