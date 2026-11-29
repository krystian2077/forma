import { layout as screen, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useModule } from '@/composition/modules';
import { useSetting } from '@/features/settings';
import { makeStyles, ReorderList, ScreenPush, Text, Toggle } from '@/ui';

import { move, parseLayout, storeLayout, toggle, type SectionId } from '../domain/summaryLayout';

const OF_RECORDS: readonly SectionId[] = ['records', 'badges'];

/** A7 Dostosuj. Every change counts at once; there is nothing to save. */
export function CustomizeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const [text, store] = useSetting('summary.sections');
  const [hasReady, setHasReady] = useSetting('summary.repsInfo');
  const { isEnabled: hasRecords } = useModule('records');

  const sections = parseLayout(text);
  const isHidden = (id: SectionId) => !hasRecords && OF_RECORDS.includes(id);
  // A section of a module that is off disappears; its place in the order stays.
  const shown = sections.filter(({ id }) => !isHidden(id));
  const isOn = (id: SectionId, value: boolean) => (id === 'ready' ? hasReady : value);
  const change = (id: SectionId) => {
    if (id === 'ready') setHasReady(!hasReady);
    else store(storeLayout(toggle(sections, id)));
  };
  const reorder = useCallback(
    (from: number, to: number) => {
      const all = parseLayout(text);
      const visible = all.filter(({ id }) => hasRecords || !OF_RECORDS.includes(id));
      const place = (index: number) => all.findIndex(({ id }) => id === visible[index]?.id);
      if (visible[to]) store(storeLayout(move(all, place(from), place(to))));
    },
    [text, hasRecords, store],
  );

  return (
    <ScreenPush
      title={t('summary.customizeTitle')}
      backLabel={t('back')}
      action={{ label: t('done'), onPress: () => router.back() }}
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {t('summary.customizeLead')}
      </Text>
      <View style={styles.list}>
        <ReorderList
          items={shown.map(({ id, isOn: value }) => ({
            id,
            title: t(`summary.sections.${id}`),
            control: (
              <Toggle
                accessibilityLabel={t(`summary.sections.${id}`)}
                isOn={isOn(id, value)}
                onChange={() => change(id)}
              />
            ),
          }))}
          labels={{ handle: t('reorder.handle'), up: t('reorder.up'), down: t('reorder.down') }}
          onMove={reorder}
        />
      </View>
      <Text variant="footnote" color="textTertiary" style={styles.lead}>
        {t('summary.customizeNote')}
      </Text>
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x8, marginHorizontal: screen.titleInset },
  list: { marginTop: spacing.x18 },
}));
