import { effects, layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useModules } from '@/composition/modules';
import { useSetting } from '@/features/settings';
import {
  EditBar,
  LockedCard,
  makeStyles,
  ReorderList,
  Segmented,
  SettingsSectionLabel,
  Text,
  Toggle,
} from '@/ui';

import type { CardDefinition } from '@/core/presentation/CardDefinition';
import { MOST_CARDS } from '../domain/layout';
import { useCards, useCatalog, useLayouts } from './CardsContext';

interface SectionProps {
  readonly definition: CardDefinition;
  readonly isOn: boolean;
  readonly isFull: boolean;
  readonly onToggle: () => void;
}

/** A section that cannot stand under this plan is dimmed, and says why (D-11). */
function SectionTexts({ definition }: Pick<SectionProps, 'definition'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { detail, unavailable } = definition.useSummary();
  const { type, module } = definition;
  return (
    <View style={[styles.texts, unavailable ? styles.dimmed : null]}>
      <Text>{t(`cards.name.${type}`)}</Text>
      <Text variant="footnote" color="textSecondary">
        {detail}
      </Text>
      {module ? (
        <Text variant="caption" color="accent">
          {t('cards.ofModule', { name: t(`modules.${module}.name`) })}
        </Text>
      ) : null}
      {unavailable ? (
        <Text variant="caption" color="accent">
          {unavailable}
        </Text>
      ) : null}
    </View>
  );
}

function SectionToggle({ definition, isOn, isFull, onToggle }: SectionProps) {
  const { t } = useTranslation();
  const { unavailable } = definition.useSummary();
  const name = t(`cards.name.${definition.type}`);
  return (
    <Toggle
      accessibilityLabel={unavailable ? `${name}, ${unavailable}` : name}
      isOn={isOn}
      isDisabled={!isOn && (isFull || Boolean(unavailable))}
      onChange={onToggle}
    />
  );
}

/** PlanEdycja: the sections of the plan are switches, because a plan is a tool. */
export function SectionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const layouts = useLayouts();
  const modules = useModules();
  const catalog = useCatalog('plan');
  const cards = useCards('plan');
  const [view, setView] = useSetting('plan.view');
  const on = cards.map(({ definition }) => definition);
  const all = [...on, ...catalog.filter((one) => !on.includes(one))];
  const isFull = on.length >= MOST_CARDS;
  const toggle = ({ type, sizes, module }: CardDefinition) => {
    if (on.some((one) => one.type === type)) return layouts.remove('plan', type);
    if (module) modules.setOn(module, true);
    layouts.add('plan', type, sizes[0]);
  };
  const move = useCallback(
    (from: number, to: number) => {
      const [held, onto] = [cards[from], cards[Math.min(to, cards.length - 1)]];
      // Only what is on has an order.
      if (held && onto) layouts.move('plan', held.placed.type, onto.placed.type);
    },
    [cards, layouts],
  );
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <EditBar
        title={t('cards.title.plan')}
        restore={t('cards.restore')}
        done={t('done')}
        onRestore={() => layouts.restore('plan')}
        onDone={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="detail" color="textSecondary" style={styles.lead}>
          {t('cards.lead.plan')}
        </Text>
        <LockedCard title={t('cards.locked.days.title')} detail={t('cards.locked.days.detail')} />
        <View style={styles.label}>
          <SettingsSectionLabel
            title={`${t('cards.sections')} · ${t('cards.count', { count: on.length, most: MOST_CARDS })}`}
          />
        </View>
        <ReorderList
          items={all.map((one) => ({
            id: one.type,
            title: t(`cards.name.${one.type}`),
            content: <SectionTexts definition={one} />,
            control: (
              <SectionToggle
                definition={one}
                isOn={on.includes(one)}
                isFull={isFull}
                onToggle={() => toggle(one)}
              />
            ),
          }))}
          labels={{ handle: t('reorder.handle'), up: t('reorder.up'), down: t('reorder.down') }}
          onMove={move}
        />
        {isFull ? (
          <Text variant="footnote" color="textTertiary" style={styles.note}>
            {t('cards.fullSections', { most: MOST_CARDS })}
          </Text>
        ) : null}
        <View style={styles.label}>
          <SettingsSectionLabel title={t('cards.defaultView')} />
        </View>
        <Segmented
          accessibilityLabel={t('cards.defaultView')}
          value={view}
          onChange={setView}
          options={[
            { value: 'list', label: t('plan.view.list') },
            { value: 'week', label: t('plan.view.week') },
          ]}
        />
        <Text variant="footnote" color="textTertiary" align="center" style={styles.note}>
          {t('cards.holdSection')}
        </Text>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.x10 },
  lead: { marginHorizontal: spacing.x4, marginBottom: spacing.x18 },
  label: { marginTop: spacing.x14, marginBottom: spacing.x8 },
  note: { marginTop: spacing.x10, marginHorizontal: spacing.x16 },
  texts: { gap: spacing.x2 },
  dimmed: { opacity: effects.unavailableOpacity },
}));
