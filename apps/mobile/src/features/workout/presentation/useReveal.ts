import { useCallback, useEffect, useRef } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';

import { scrollInto, useMotion } from '@/ui';

interface Row {
  readonly parent: string;
  readonly y: number;
  readonly height: number;
}

/** Says where a view lies within its parent; the content of the list is the parent "". */
export type Report = (key: string, parent: string) => (event: LayoutChangeEvent) => void;

/** Keeps the row that is being typed above the keys, also one that has only just appeared. */
export function useReveal(active: string | null) {
  const scroll = useRef<ScrollViewInstance>(null);
  const rows = useRef(new Map<string, Row>());
  const window = useRef({ offset: 0, viewport: 0, active });
  const isAnimated = useMotion() === 'full';

  const reveal = useCallback(() => {
    const { active: key, offset, viewport } = window.current;
    const row = key === null ? undefined : rows.current.get(key);
    if (!row || viewport === 0) return;
    let top = row.y;
    let parent = rows.current.get(row.parent);
    while (parent) {
      top += parent.y;
      parent = rows.current.get(parent.parent);
    }
    const y = scrollInto({ top, height: row.height, offset, viewport });
    if (y !== null) scroll.current?.scrollTo({ y, animated: isAnimated });
  }, [isAnimated]);

  const report = useCallback<Report>(
    (key, parent) =>
      ({ nativeEvent: { layout } }) => {
        rows.current.set(key, { parent, y: layout.y, height: layout.height });
        if (key === window.current.active) reveal();
      },
    [reveal],
  );
  const onLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      window.current.viewport = nativeEvent.layout.height;
      reveal();
    },
    [reveal],
  );
  const onScroll = useCallback(({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    window.current.offset = nativeEvent.contentOffset.y;
  }, []);
  useEffect(() => {
    window.current.active = active;
    reveal();
  }, [active, reveal]);
  return { scroll, report, onLayout, onScroll };
}
