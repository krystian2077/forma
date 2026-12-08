import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';

import { usePlanTexts } from '@/features/plan';
import { Card, makeStyles, Text } from '@/ui';

import { timesAWeek, trainingsOf, type PlanSnapshot } from '../domain/snapshot';

const TIMES = '×';
const NBSP = ' ';

/** "Mój plan · 5 dni" and the trainings of the week: what the recipient will get. */
export function SharedPlanCard({ snapshot }: { readonly snapshot: PlanSnapshot }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { days } = usePlanTexts();
  const trainings = trainingsOf(snapshot)
    .map(({ name, times }) => (times > 1 ? `${name} ${TIMES}${times}` : name))
    .join(' · ');
  return (
    <Card isWashed style={styles.card}>
      <Text variant="captionCaps" color="accent" isUppercase>
        {t('planSharing.eyebrow')}
      </Text>
      <Text variant="title3" accessibilityRole="header">
        {`${snapshot.name} · ${days(timesAWeek(snapshot)).replace(' ', NBSP)}`}
      </Text>
      <Text variant="callout" color="textOnCardDim">
        {trainings}
      </Text>
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  card: { padding: spacing.x16, gap: spacing.x6 },
}));
