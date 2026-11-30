import { spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useEquipmentName } from '@/features/library';
import {
  Card,
  ChipRow,
  makeStyles,
  ScreenPush,
  SectionHeader,
  Symbol,
  Text,
  Touchable,
} from '@/ui';

import {
  filtered,
  filtersOf,
  isForHome,
  type Program,
  type ProgramFilter,
} from '../domain/program';
import { usePrograms } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

const CHEVRON = 14;
const WEEK = [1, 2, 3, 4, 5, 6, 7] as const;

function ProgramCard({ program }: { readonly program: Program }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { days, level, weekdays } = usePlanTexts();
  const equipmentName = useEquipmentName();
  const meta = `${days(program.daysPerWeek)} · ${level(program.level)}`;
  const [only] = program.equipment;
  const place = isForHome(program) ? t('plan.home') : t('plan.gym');
  const kind = program.equipment.length === 1 && only ? equipmentName(only) : null;
  const tags = [kind, place, t(`plan.goal.${program.goal}`)].filter((tag) => tag !== null);
  return (
    <Touchable
      accessibilityLabel={[program.name, meta, weekdays(program.weekdays), ...tags].join(', ')}
      scale="card"
      onPress={() =>
        router.push({
          pathname: '/programs/[id]',
          params: { id: program.id, ...(mode ? { mode } : {}) },
        })
      }
    >
      <Card style={styles.card}>
        <View style={styles.head}>
          <View style={styles.texts}>
            <Text variant="body">{program.name}</Text>
            <Text variant="footnote" color="textSecondary">
              {meta}
            </Text>
          </View>
          <Symbol name="chevron.right" size={CHEVRON} color="textQuaternary" />
        </View>
        <View style={styles.week}>
          {WEEK.map((weekday) => (
            <View
              key={weekday}
              style={[styles.bar, program.weekdays.includes(weekday) && styles.barOn]}
            />
          ))}
        </View>
        <View style={styles.tags}>
          {tags.map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text variant="captionStrong" color="textOnCardDim">
                {tag}
              </Text>
            </View>
          ))}
        </View>
      </Card>
    </Touchable>
  );
}

/** KatalogPlanow. "Dobrane dla Ciebie" joins with the questions of Session 10. */
export function ProgramsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const programs = usePrograms();
  const { days } = usePlanTexts();
  const [filter, setFilter] = useState<ProgramFilter>('all');
  const shown = filtered(programs, filter);
  const label = (one: ProgramFilter) => {
    if (one === 'all') return t('plan.all');
    return one === 'home' ? t('plan.homeFilter') : days(one);
  };
  return (
    <ScreenPush title={t('plan.programs')} backLabel={t('back')}>
      <View style={styles.filters}>
        <ChipRow
          value={filter}
          onChange={setFilter}
          options={filtersOf(programs).map((value) => ({ value, label: label(value) }))}
        />
      </View>
      <SectionHeader title={t('plan.allPrograms')} detail={String(shown.length)} />
      <View style={styles.list}>
        {shown.map((program) => (
          <ProgramCard key={program.id} program={program} />
        ))}
      </View>
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  filters: { marginTop: spacing.x12, marginBottom: spacing.x16 },
  list: { marginTop: spacing.x10, gap: spacing.x10 },
  card: { padding: spacing.x16, gap: spacing.x10 },
  head: { flexDirection: 'row', gap: spacing.x8 },
  texts: { flex: 1, gap: spacing.x2 },
  week: { flexDirection: 'row', gap: spacing.x4 },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.fill2 },
  barOn: { backgroundColor: colors.accent },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6 },
  tag: {
    paddingHorizontal: spacing.x8,
    paddingVertical: spacing.x4,
    borderRadius: 9,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
}));
