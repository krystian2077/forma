import { spacing } from '@forma/design';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { ScrollView, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';

import { makeStyles, scrollInto, useMotion } from '@/ui';

import type { Row } from '../domain/setGrid';
import { useWorkout } from './WorkoutContext';

interface Places {
  readonly onGrid: (event: LayoutChangeEvent) => void;
  readonly onRow: (key: string, event: LayoutChangeEvent) => void;
}

const PlacesContext = createContext<Places | null>(null);

export const rowKey = ({ slot }: Row): string => `${slot.isWarmup ? 'R' : 'W'}${slot.position}`;

const isTyped = ({ state }: Row): boolean => state === 'active' || state === 'editing';

/** Tells the list around it where a row is. */
export function useRowPlace(key: string): (event: LayoutChangeEvent) => void {
  const places = useContext(PlacesContext);
  return useCallback((event) => places?.onRow(key, event), [places, key]);
}

export function useGridPlace(): ((event: LayoutChangeEvent) => void) | undefined {
  return useContext(PlacesContext)?.onGrid;
}

interface Layout {
  readonly y: number;
  readonly height: number;
}

/** The list of sets. The one being typed is always in sight, also above a tall keypad. */
export function RowScroll({ children }: { readonly children: ReactNode }) {
  const styles = useStyles();
  const isMoving = useMotion() !== 'none';
  const list = useRef<ScrollViewInstance>(null);
  const seen = useRef({ offset: 0, viewport: 0, grid: 0 });
  const rows = useRef(new Map<string, Layout>());
  const active = useWorkout((view) => {
    const row = view?.rows.find(isTyped);
    return row ? rowKey(row) : '';
  });
  const wanted = useRef(active);

  const show = useCallback(() => {
    const row = rows.current.get(wanted.current);
    const { offset, viewport, grid } = seen.current;
    if (!row || viewport === 0) return;
    const y = scrollInto({ top: grid + row.y, height: row.height, offset, viewport });
    if (y !== null) list.current?.scrollTo({ y, animated: isMoving });
  }, [isMoving]);

  useEffect(() => {
    wanted.current = active;
    show();
  }, [active, show]);

  const places = useMemo<Places>(
    () => ({
      onGrid({ nativeEvent }) {
        seen.current.grid = nativeEvent.layout.y;
        show();
      },
      onRow(key, { nativeEvent }) {
        rows.current.set(key, nativeEvent.layout);
        if (key === wanted.current) show();
      },
    }),
    [show],
  );

  return (
    <PlacesContext value={places}>
      <ScrollView
        ref={list}
        testID="sets"
        style={styles.list}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          seen.current.offset = nativeEvent.contentOffset.y;
        }}
        onLayout={({ nativeEvent }) => {
          seen.current.viewport = nativeEvent.layout.height;
          show();
        }}
      >
        {children}
      </ScrollView>
    </PlacesContext>
  );
}

const useStyles = makeStyles(() => ({
  // What scrolls away ends below the bar of progress, not at it.
  list: { marginTop: spacing.x8 },
  content: { paddingBottom: spacing.x4 },
}));
