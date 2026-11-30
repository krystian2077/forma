import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BackButton,
  ChipRow,
  EmptyState,
  Glass,
  LargeTitle,
  makeStyles,
  PrimaryButton,
  SearchField,
  Symbol,
  Text,
  TextButton,
  Touchable,
} from '@/ui';

import type { Exercise } from '../domain/Exercise';
import { groupsOf, PARTS, type Order, type Part } from '../domain/parts';
import { useExerciseSearch } from './LibraryContext';
import { ExerciseRow, GroupRow, rowsOf, type Actions, type Row } from './LibraryRows';

const CLOSEST = 5;

interface FoundNothingProps {
  readonly text: string;
  readonly onOwn: (name: string) => void;
}

/** BibliotekaBrak. */
function FoundNothing({ text, onOwn }: FoundNothingProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const typed = text.trim();
  const name = typed.charAt(0).toUpperCase() + typed.slice(1);
  return (
    <View style={styles.nothing}>
      <EmptyState
        symbol="magnifyingglass"
        title={t('library.nothing')}
        description={t('library.nothingNote')}
      >
        <PrimaryButton
          label={t('library.addNamed', { name })}
          symbol="plus"
          onPress={() => onOwn(name)}
        />
      </EmptyState>
    </View>
  );
}

function useRows(text: string, part: Part | null, order: Order) {
  const { t } = useTranslation();
  const search = useExerciseSearch();
  return useMemo(() => {
    const typed = text.trim();
    const found = search.find(typed);
    if (typed) {
      const exact = search.isExact(typed);
      const rows = rowsOf(exact ? found : found.slice(0, CLOSEST), 'found');
      const title = t(exact ? 'library.found' : 'library.closest');
      const head: Row = { kind: 'group', key: 'found', title, count: rows.length };
      return { isExact: exact, rows: rows.length > 0 ? [head, ...rows] : [] };
    }
    const rows = groupsOf(found, part, order).flatMap(({ part: one, exercises }): Row[] => [
      {
        kind: 'group',
        key: `group ${one}`,
        title: one ? t(`library.part.${one}`) : t('library.other'),
        count: exercises.length,
      },
      ...rowsOf(exercises, String(one)),
    ]);
    return { isExact: true, rows };
  }, [search, text, part, order, t]);
}

interface LibraryScreenProps extends Actions {
  readonly badgeOf: (exercise: Exercise) => string | null;
  /** The badges may have changed. */
  readonly version: unknown;
  readonly onOwn: (name: string) => void;
}

/** Biblioteka. What its buttons do depends on where it was opened from. */
export function LibraryScreen({ badgeOf, version, onOpen, onAdd, onOwn }: LibraryScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { top, bottom } = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [part, setPart] = useState<Part | null>(null);
  const [order, setOrder] = useState<Order>('popular');
  const { rows, isExact } = useRows(text, part, order);
  const isSearching = text.trim() !== '';
  const render = useCallback(
    ({ item }: { item: Row }) =>
      item.kind === 'group' ? (
        <GroupRow title={item.title} count={item.count} />
      ) : (
        <ExerciseRow row={item} badge={badgeOf(item.exercise)} onOpen={onOpen} onAdd={onAdd} />
      ),
    [badgeOf, onOpen, onAdd],
  );
  const header = (
    <View>
      <View style={styles.bar}>
        <BackButton accessibilityLabel={t('back')} onPress={() => router.back()} />
        <Touchable
          accessibilityLabel={t(order === 'popular' ? 'library.popular' : 'library.alphabet')}
          accessibilityHint={t('library.orderHint')}
          feedback="selection"
          onPress={() => setOrder(order === 'popular' ? 'alphabet' : 'popular')}
        >
          <Glass cornerRadius={20} style={styles.order}>
            <Symbol name="line.3.horizontal.decrease" size={14} color="text" />
            <Text variant="calloutStrong">
              {t(order === 'popular' ? 'library.popular' : 'library.alphabet')}
            </Text>
          </Glass>
        </Touchable>
      </View>
      <LargeTitle title={t('plan.library')} />
      <View style={styles.search}>
        <SearchField
          placeholder={t('library.search')}
          clearLabel={t('library.clear')}
          value={text}
          onChange={setText}
        />
        {isSearching ? null : (
          <ChipRow
            value={part}
            onChange={setPart}
            options={[
              { value: null, label: t('plan.all') },
              ...PARTS.map((value) => ({ value, label: t(`library.part.${value}`) })),
            ]}
          />
        )}
      </View>
      {isExact ? null : <FoundNothing text={text} onOwn={onOwn} />}
    </View>
  );
  return (
    <View style={styles.screen}>
      <FlatList
        data={rows}
        extraData={version}
        keyExtractor={({ key }) => key}
        renderItem={render}
        ListHeaderComponent={header}
        ListFooterComponent={
          isExact ? (
            <TextButton label={t('library.own')} onPress={() => onOwn(text.trim())} />
          ) : undefined
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        contentContainerStyle={{
          paddingTop: top + layout.pushScreenTopInset,
          paddingBottom: bottom + spacing.x34,
          paddingHorizontal: layout.screenMargin,
        }}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.x6,
  },
  order: {
    minHeight: 40,
    paddingHorizontal: spacing.x14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x6,
  },
  search: { marginTop: spacing.x12, gap: spacing.x12 },
  nothing: { marginTop: spacing.x34 },
}));
