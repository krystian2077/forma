import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSetting, useSettingsVersion } from '@/features/settings';
import { View } from 'react-native';

import { useModules } from '@/composition/modules';
import { ListRow, makeStyles, SettingsGroup, Text, Toggle, Touchable } from '@/ui';

import { CATALOG, type Section } from '../domain/catalog';
import { highlight, matches } from '../domain/searchSettings';
import { layout, spacing } from '@forma/design';

const PLACES: Readonly<Record<Section, Href>> = {
  training: '/settings/training',
  summary: '/workout/customize',
  appearance: '/settings/appearance',
  motion: '/settings/motion',
  account: '/settings/account',
  modules: '/settings/modules',
};

type Entry = (typeof CATALOG)[number];

function Title({ title, query }: { readonly title: string; readonly query: string }) {
  const parts = highlight(title, query);
  if (!parts) return <Text>{title}</Text>;
  const [before, found, after] = parts;
  return (
    <Text>
      {before}
      <Text color="accent">{found}</Text>
      {after}
    </Text>
  );
}

function FlagControl({ entry, title }: { entry: Extract<Entry, { kind: 'flag' }>; title: string }) {
  const [isOn, setOn] = useSetting(entry.key);
  return <Toggle accessibilityLabel={title} isOn={isOn} onChange={setOn} />;
}

function Found({ entry, query }: { readonly entry: Entry; readonly query: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const title = t(`settings.item.${entry.id}.title`);
  const place = t(`settings.${entry.section}`);
  return (
    <View style={styles.row}>
      <Touchable
        accessibilityLabel={`${title}, ${place}`}
        scale="card"
        onPress={() => router.push(PLACES[entry.section])}
        style={styles.texts}
      >
        <Title title={title} query={query} />
        <Text variant="footnote" color="textSecondary">
          {place}
        </Text>
      </Touchable>
      {entry.kind === 'flag' ? <FlagControl entry={entry} title={title} /> : null}
    </View>
  );
}

function Modules({ query }: { readonly query: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const modules = useModules();
  useSettingsVersion();
  const found = modules
    .available()
    .filter(({ id }) =>
      matches({ title: t(`modules.${id}.name`), synonyms: t(`modules.${id}.description`) }, query),
    );
  if (found.length === 0) return null;
  return (
    <SettingsGroup title={t('settings.modules')}>
      {found.map(({ id }) => (
        <ListRow
          key={id}
          title={t(`modules.${id}.name`)}
          subtitle={t(`modules.${id}.description`)}
          onPress={() => router.push({ pathname: '/settings/module/[id]', params: { id } })}
        />
      ))}
    </SettingsGroup>
  );
}

/** UstawieniaSzukaj: the switches work here as well. */
export function SearchResults({ query }: { readonly query: string }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const modules = useModules();
  const found = CATALOG.filter(
    (entry) => !('module' in entry) || modules.isActive(entry.module),
  ).filter(({ id }) =>
    matches(
      { title: t(`settings.item.${id}.title`), synonyms: t(`settings.item.${id}.synonyms`) },
      query,
    ),
  );
  const isEmpty =
    found.length === 0 &&
    !modules
      .available()
      .some(({ id }) =>
        matches(
          { title: t(`modules.${id}.name`), synonyms: t(`modules.${id}.description`) },
          query,
        ),
      );
  if (isEmpty) {
    return (
      <Text variant="subhead" color="textSecondary" align="center" style={styles.none}>
        {t('settings.nothingFound')}
      </Text>
    );
  }
  return (
    <>
      {found.length > 0 ? (
        <SettingsGroup title={t('settings.title')}>
          {found.map((entry) => (
            <Found key={entry.id} entry={entry} query={query} />
          ))}
        </SettingsGroup>
      ) : null}
      <Modules query={query} />
    </>
  );
}

const useStyles = makeStyles(() => ({
  none: { marginTop: spacing.x34 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    minHeight: layout.rowMinHeight,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x10,
  },
  texts: { flex: 1, gap: spacing.x2 },
}));
