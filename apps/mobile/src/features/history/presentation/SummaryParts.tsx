import { radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Slot } from '@/composition/modules';
import { formatClock, formatDayMonth } from '@/platform/format/format';
import { Card, ListGroup, makeStyles, Note, SectionHeader, StatTile, Symbol, Text } from '@/ui';

import type { Summary, SummaryRow } from '../application/summary';
import type { Block, TileId } from '../domain/summaryLayout';
import { useSummary } from './HistoryContext';
import { useHistoryTexts, volumeText } from './useHistoryTexts';

const ARROW = 14;

export function Tiles({ tiles }: { readonly tiles: readonly TileId[] }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { workout } = useSummary();
  const values: Record<TileId, { value: string; unit?: string }> = {
    time: { value: formatClock(workout.seconds) },
    volume: { value: volumeText(workout.grams), unit: 'kg' },
    sets: { value: String(workout.sets) },
  };
  return (
    <View style={styles.tiles}>
      {tiles.map((tile) => (
        <StatTile
          key={tile}
          label={t(`summary.sections.${tile}`)}
          {...values[tile]}
          isRolling
          style={styles.tile}
        />
      ))}
    </View>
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
  return sentences.length > 0 ? <Note text={sentences.join(' ')} /> : null;
}

/** One section of the summary. Those of modules come through slots. */
export function SummaryBlock({ block }: { readonly block: Block }) {
  switch (block.kind) {
    case 'tiles':
      return <Tiles tiles={block.tiles} />;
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
  return <Note text={t('summary.firstNote')} />;
}

/** Shared by the cards that modules add. */
export function SummaryCard({ children }: { readonly children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.card} style={styles.card}>
      {children}
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  tiles: { flexDirection: 'row', gap: spacing.x8 },
  tile: { flex: 1 },
  week: { gap: spacing.x10, marginTop: spacing.x6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x6,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x12,
  },
  name: { flex: 1 },
  card: { padding: spacing.x16, gap: spacing.x12 },
}));
