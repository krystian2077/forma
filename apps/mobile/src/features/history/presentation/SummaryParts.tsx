import { spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Slot } from '@/composition/modules';
import { formatClock, formatDayMonth } from '@/platform/format/format';
import {
  ListGroup,
  makeStyles,
  Note,
  SectionHeader,
  StatTile,
  Symbol,
  Text,
  type TextColor,
} from '@/ui';

import type { Summary, SummaryRow } from '../application/summary';
import type { Block, TileId } from '../domain/summaryLayout';
import { useSummary } from './HistoryContext';
import { useHistoryTexts, volumeText } from './useHistoryTexts';

const ARROW = 14;
/** Three tiles in a row do not fit a word of this size. */
const LARGE_TEXT = 1.3;

/** A section owns the space above it: one that is empty must not leave a gap. */
export function Section({ children }: { readonly children: ReactNode }) {
  const styles = useStyles();
  return <View style={styles.section}>{children}</View>;
}

interface Tile {
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
  readonly color?: TextColor;
  readonly isRolling?: boolean;
}

/** Side by side, and one under another when the text is large. */
export function TilesOf({ tiles }: { readonly tiles: readonly Tile[] }) {
  const styles = useStyles();
  const { fontScale } = useWindowDimensions();
  const isStacked = fontScale > LARGE_TEXT;
  return (
    <View style={[styles.tiles, isStacked && styles.stacked]}>
      {tiles.map((tile) => (
        <StatTile key={tile.label} {...tile} style={isStacked ? styles.tileStacked : styles.tile} />
      ))}
    </View>
  );
}

function Tiles({ tiles }: { readonly tiles: readonly TileId[] }) {
  const { t } = useTranslation();
  const { workout } = useSummary();
  const values: Record<TileId, { value: string; unit?: string }> = {
    time: { value: formatClock(workout.seconds) },
    volume: { value: volumeText(workout.grams), unit: 'kg' },
    sets: { value: String(workout.sets) },
  };
  return (
    <TilesOf
      tiles={tiles.map((tile) => ({
        label: t(`summary.sections.${tile}`),
        ...values[tile],
        isRolling: true,
      }))}
    />
  );
}

const isUp = ({ comparison }: SummaryRow): boolean =>
  comparison.kind !== 'same' && comparison.difference > 0;

/** Down is grey and not red: a weaker day is not a mistake (docs/09 §3). */
function WeekRow({ row }: { readonly row: SummaryRow }) {
  const styles = useStyles();
  const { comparison } = useHistoryTexts();
  const color = isUp(row) ? 'accent' : 'textSecondary';
  const text = comparison(row.comparison);
  return (
    <View accessible accessibilityLabel={`${row.name}, ${text}`} style={styles.row}>
      <Text variant="subhead" style={styles.name}>
        {row.name}
      </Text>
      {row.comparison.kind === 'same' ? null : (
        <Symbol name={isUp(row) ? 'arrow.up' : 'arrow.down'} size={ARROW} color={color} />
      )}
      <Text variant="subheadStrong" color={color}>
        {text}
      </Text>
    </View>
  );
}

function Week() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { rows, comparedWith } = useSummary();
  if (rows.length === 0) return <FirstNote />;
  const detail = comparedWith
    ? t('summary.comparedWith', { date: formatDayMonth(comparedWith) })
    : t('summary.comparedWithLast');
  return (
    <View style={styles.week}>
      <SectionHeader title={t('summary.sections.week')} detail={detail} />
      <ListGroup>
        {rows.map((row) => (
          <WeekRow key={row.exerciseId} row={row} />
        ))}
      </ListGroup>
    </View>
  );
}

const readyText = (
  { ready }: Summary,
  text: (one: Summary['ready'][number]) => string,
): readonly string[] => ready.map(text);

function Ready() {
  const { t } = useTranslation();
  const summary = useSummary();
  const { strongest } = useHistoryTexts();
  const { workout, strongestWeeks } = summary;
  const sentences = [
    ...(strongestWeeks === null ? [] : [strongest(workout.name, strongestWeeks)]),
    ...readyText(summary, ({ name, target }) =>
      t('summary.ready', { name, sets: target.sets, reps: target.mostReps }),
    ),
  ];
  if (sentences.length === 0) return null;
  return (
    <Section>
      <Note text={sentences.join(' ')} />
    </Section>
  );
}

/** One section of the summary. Those of modules come through slots. */
export function SummaryBlock({ block }: { readonly block: Block }) {
  switch (block.kind) {
    case 'tiles':
      return (
        <Section>
          <Tiles tiles={block.tiles} />
        </Section>
      );
    case 'records':
      return <Slot name="summary.records" />;
    case 'week':
      return <Week />;
    case 'badges':
      return <Slot name="summary.badges" />;
    case 'ready':
      return <Ready />;
  }
}

export function FirstNote() {
  const { t } = useTranslation();
  return (
    <Section>
      <Note text={t('summary.firstNote')} />
    </Section>
  );
}

const useStyles = makeStyles(() => ({
  tiles: { flexDirection: 'row', gap: spacing.x8 },
  stacked: { flexDirection: 'column' },
  tile: { flex: 1 },
  // A basis of zero would be a height of zero here.
  tileStacked: { flexGrow: 0 },
  section: { marginTop: spacing.x12 },
  week: { gap: spacing.x10, marginTop: spacing.x18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x6,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x12,
  },
  name: { flex: 1 },
}));
