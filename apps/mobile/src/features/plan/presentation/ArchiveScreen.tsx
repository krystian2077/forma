import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LocalDate } from '@/core/domain/LocalDate';
import { formatDayMonth } from '@/platform/format/format';
import { ListGroup, ListRow, makeStyles, Note, ScreenPush, TextButton, useHaptics } from '@/ui';

import { useArchived, usePlanStore } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

/** Plans replaced by another one. Restoring only swaps the two, so it can be undone here as well. */
export function ArchiveScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const store = usePlanStore();
  const archived = useArchived();
  const { days } = usePlanTexts();
  const restore = (id: string) => {
    store.restore(id);
    haptics.setSaved();
    router.dismissTo('/plan');
  };
  return (
    <ScreenPush title={t('plan.archive')} backLabel={t('back')}>
      <View style={styles.list}>
        <ListGroup>
          {archived.map(({ id, name, days: count, archivedAt }) => {
            const date = formatDayMonth(LocalDate.fromInstant(new Date(archivedAt)));
            return (
              <ListRow
                key={id}
                title={name}
                subtitle={`${days(count)} · ${t('plan.archivedOn', { date })}`}
                control={<TextButton label={t('plan.restore')} onPress={() => restore(id)} />}
              />
            );
          })}
        </ListGroup>
        <Note text={t('plan.archiveNote')} />
      </View>
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({ list: { marginTop: spacing.x16, gap: spacing.x12 } }));
