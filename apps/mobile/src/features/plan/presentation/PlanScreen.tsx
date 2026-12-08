import { layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { Slot } from '@/composition/modules';
import { CardGrid, CustomizePill } from '@/features/cards';
import { useExerciseSearch } from '@/features/library';
import { useSetting } from '@/features/settings';
import {
  Appear,
  Card,
  EmptyState,
  IconSquare,
  ListGroup,
  ListRow,
  makeStyles,
  PrimaryButton,
  ScreenTab,
  SecondaryButton,
  SectionHeader,
  Segmented,
  Symbol,
  Text,
  TextButton,
  Touchable,
  type SymbolName,
} from '@/ui';

import type { PlanDay } from '../domain/planDay';
import { useArchived, usePlan, usePlanExercises, usePrograms } from './PlanContext';
import { WeekView } from './WeekView';
import { usePlanTexts } from './usePlanTexts';

const TOP_GAP = 60;
const TILE = 40;
const CHEVRON = 14;
const SHOWN_NAMES = 3;

interface Place {
  readonly weekday: IsoWeekday | null;
  readonly day: PlanDay;
}

/** A training done twice a week stands in both places; one without a day is at the end. */
const placesOf = (days: readonly PlanDay[]): readonly Place[] => [
  ...days
    .flatMap((day): Place[] => day.weekdays.map((weekday) => ({ weekday, day })))
    .sort((a, b) => Number(a.weekday) - Number(b.weekday)),
  ...days.filter(({ weekdays }) => weekdays.length === 0).map((day) => ({ weekday: null, day })),
];

function DayRow({ weekday, day }: Place) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const exercises = usePlanExercises();
  const { weekdayShort, weekdayLong, minutes } = usePlanTexts();
  const names = day.items.flatMap(({ exerciseId }) => exercises.find(exerciseId)?.name ?? []);
  const shown = names.slice(0, SHOWN_NAMES).join(', ');
  const more = names.length > SHOWN_NAMES ? `+${names.length - SHOWN_NAMES}` : '';
  const list = shown || t('plan.noExercises');
  const spoken = [weekday ? weekdayLong(weekday) : '', day.name, `${list} ${more}`.trim()];
  return (
    <Touchable
      accessibilityLabel={spoken.filter(Boolean).join(', ')}
      accessibilityHint={minutes(day.items.length)}
      scale="card"
      onPress={() => router.push({ pathname: '/plan/day/[id]', params: { id: day.id } })}
      style={styles.row}
    >
      <View style={styles.tile}>
        <Text variant="captionStrong" color="textOnCardDim" isUppercase maxFontSizeMultiplier={1.2}>
          {weekday ? weekdayShort(weekday) : '–'}
        </Text>
      </View>
      <View style={styles.texts}>
        <Text variant="bodyRowStrong">{day.name}</Text>
        <View style={styles.names}>
          <Text variant="footnote" color="textSecondary" numberOfLines={1} style={styles.cut}>
            {list}
          </Text>
          {more ? (
            <Text variant="footnote" color="textSecondary">
              {more}
            </Text>
          ) : null}
        </View>
      </View>
      <Symbol name="chevron.right" size={CHEVRON} color="textQuaternary" />
    </Touchable>
  );
}

interface TileProps {
  readonly title: string;
  readonly detail: string;
  readonly symbol: SymbolName;
  readonly onPress: () => void;
}

function Tile({ title, detail, symbol, onPress }: TileProps) {
  const styles = useStyles();
  return (
    <Touchable
      accessibilityLabel={`${title}, ${detail}`}
      scale="card"
      onPress={onPress}
      style={styles.half}
    >
      <Card style={styles.card}>
        <IconSquare symbol={symbol} size={36} tone="tint" />
        <View style={styles.cardTexts}>
          <Text variant="subheadStrong">{title}</Text>
          <Text variant="caption" color="textSecondary">
            {detail}
          </Text>
        </View>
      </Card>
    </Touchable>
  );
}

function Discover() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { plans } = usePlanTexts();
  const count = useExerciseSearch().find('').length;
  return (
    <View style={styles.section}>
      <SectionHeader title={t('plan.discover')} />
      <ListGroup>
        <ListRow
          title={t('forMe.title')}
          subtitle={t('forMe.short')}
          icon={<IconSquare symbol="sparkles" size={36} />}
          onPress={() => router.push('/plan/for-me')}
        />
      </ListGroup>
      <View style={styles.tiles}>
        <Tile
          title={t('plan.programs')}
          detail={plans(usePrograms().length)}
          symbol="list.bullet.rectangle"
          onPress={() => router.push('/programs')}
        />
        <Tile
          title={t('plan.library')}
          detail={t('plan.described', { count })}
          symbol="dumbbell.fill"
          onPress={() => router.push('/library')}
        />
      </View>
    </View>
  );
}

function Archive() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const archived = useArchived();
  if (archived.length === 0) return null;
  return (
    <View style={styles.archive}>
      <ListGroup>
        <ListRow
          title={t('plan.archive')}
          value={String(archived.length)}
          onPress={() => router.push('/plan/archive')}
        />
      </ListGroup>
    </View>
  );
}

function NoPlan() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={{ marginTop: TOP_GAP }}>
      <Appear>
        <EmptyState
          emphasis="hero"
          symbol="list.bullet.rectangle"
          title={t('noPlan.title')}
          description={t('emptyPlan.description')}
        >
          <PrimaryButton label={t('forMe.title')} onPress={() => router.push('/plan/for-me')} />
          <SecondaryButton
            label={t('noPlan.browsePrograms')}
            onPress={() => router.push('/programs')}
          />
          <TextButton label={t('noPlan.own')} onPress={() => router.push('/plan/own')} />
        </EmptyState>
      </Appear>
    </View>
  );
}

type PlanView = 'list' | 'week';

/** B1 Plan. */
export function PlanScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const plan = usePlan();
  const { days: daysText, weekdays } = usePlanTexts();
  const days = plan?.days ?? [];
  const [view] = useSetting('plan.view');
  const [chosen, setChosen] = useState<PlanView | null>(null);
  const shown = chosen ?? view;
  if (days.length === 0) {
    return (
      <ScreenTab title={t('tabs.plan')} hasGlow={false}>
        <NoPlan />
        <Archive />
      </ScreenTab>
    );
  }
  const all = days.flatMap((day) => day.weekdays);
  const eyebrow = [t('plan.yours'), daysText(all.length || days.length), weekdays(all)];
  return (
    <ScreenTab
      title={t('tabs.plan')}
      eyebrow={eyebrow.filter(Boolean).join(' · ')}
      hasGlow={false}
      action={<CustomizePill onPress={() => router.push('/plan/sections')} />}
    >
      <View style={styles.switch}>
        <Segmented<PlanView>
          accessibilityLabel={t('cards.defaultView')}
          value={shown}
          onChange={setChosen}
          options={[
            { value: 'list', label: t('plan.view.list') },
            { value: 'week', label: t('plan.view.week') },
          ]}
        />
      </View>
      <Appear key={shown} style={styles.first}>
        {shown === 'week' ? (
          <WeekView days={days} />
        ) : (
          <ListGroup>
            {placesOf(days).map(({ weekday, day }) => (
              <DayRow key={`${weekday} ${day.id}`} weekday={weekday} day={day} />
            ))}
          </ListGroup>
        )}
        <SecondaryButton
          label={t('plan.newDay')}
          symbol="plus"
          onPress={() => router.push({ pathname: '/plan/day/[id]', params: { id: 'new' } })}
        />
      </Appear>
      <CardGrid screen="plan" />
      <Appear index={1}>
        <Discover />
        <Slot name="plan.end" />
        <Archive />
      </Appear>
    </ScreenTab>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  switch: { marginTop: spacing.x14 },
  first: { marginTop: spacing.x14, gap: spacing.x10 },
  section: { marginTop: spacing.x20, gap: spacing.x10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x10,
  },
  tile: {
    minWidth: TILE,
    minHeight: TILE,
    borderRadius: radius.icon42,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
  names: { flexDirection: 'row', gap: spacing.x4 },
  cut: { flexShrink: 1 },
  tiles: { flexDirection: 'row', gap: spacing.x10 },
  half: { flex: 1 },
  card: { flex: 1, padding: spacing.x14, gap: spacing.x10 },
  cardTexts: { gap: spacing.x2 },
  archive: { marginTop: spacing.x20 },
}));
