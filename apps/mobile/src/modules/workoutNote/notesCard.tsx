import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { useHistory, useHistoryVersion } from '@/features/history';
import { formatShortDate } from '@/platform/format/format';
import { Card, makeStyles, Symbol, Text, Touchable } from '@/ui';

const SHOWN = 3;
/** Older ones nobody looks for here. */
const LOOKED_AT = 60;

function useNotes() {
  const { repository } = useHistory();
  const version = useHistoryVersion();
  return useMemo(() => {
    const workouts = version >= 0 ? repository.workouts().slice(0, LOOKED_AT) : [];
    return workouts
      .map(({ id, name, date }) => ({ id, name, date, note: repository.noteOf(id) }))
      .filter(({ note }) => note !== '')
      .slice(0, SHOWN);
  }, [repository, version]);
}

/** Notatki in the history. */
export const notesCard: CardDefinition = {
  type: 'notes',
  screen: 'history',
  category: 'progress',
  sizes: ['large'],
  module: 'workoutNote',
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const [last] = useNotes();
    return { hasData: last !== undefined, detail: t('cards.detail.notes') };
  },
  Card() {
    const { t } = useTranslation();
    const router = useRouter();
    const styles = useStyles();
    const notes = useNotes();
    return (
      <Card cornerRadius={radius.setGrid} style={styles.card}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {t('cards.name.notes')}
        </Text>
        {notes.map(({ id, name, date, note }) => {
          const when = `${name} · ${formatShortDate(date.toString())}`;
          return (
            <Touchable
              key={id}
              accessibilityLabel={`${note}, ${when}`}
              scale="card"
              onPress={() => router.push({ pathname: '/history/[id]', params: { id } })}
              style={styles.note}
            >
              <Text variant="subhead" numberOfLines={2}>
                {note}
              </Text>
              <Text variant="caption" color="textSecondary">
                {when}
              </Text>
            </Touchable>
          );
        })}
      </Card>
    );
  },
  Preview: () => <Symbol name="text.quote" size={26} color="accent" />,
};

const useStyles = makeStyles(() => ({
  card: { padding: spacing.x16, gap: spacing.x12 },
  note: { gap: spacing.x2 },
}));
