import { usePathname, useRouter, type Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { TabBar, type TabBarItem } from '@/ui';

interface TabRoute {
  readonly key: 'workout' | 'plan' | 'history';
  readonly href: Href & string;
  readonly symbol: TabBarItem['symbol'];
}

const ROUTES: readonly TabRoute[] = [
  { key: 'workout', href: '/', symbol: 'dumbbell.fill' },
  { key: 'plan', href: '/plan', symbol: 'list.bullet.rectangle' },
  { key: 'history', href: '/history', symbol: 'chart.xyaxis.line' },
];

/** expo-router/ui is experimental (ADR-0020): nothing outside this file may import it. */
export function AppTabs() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const items = ROUTES.map(({ key, symbol }) => ({ key, symbol, label: t(`tabs.${key}`) }));
  const active = ROUTES.find(({ href }) => href === pathname) ?? ROUTES[0];

  const select = (key: string): void => {
    const route = ROUTES.find((candidate) => candidate.key === key);
    if (route) router.navigate(route.href);
  };

  return (
    <Tabs>
      {/* Of its own the slot grows with its content, and the last lines end below the screen. */}
      <TabSlot style={styles.slot} />
      <TabList style={{ display: 'none' }}>
        {ROUTES.map(({ key, href }) => (
          <TabTrigger key={key} name={key} href={href} />
        ))}
      </TabList>
      <TabBar
        items={items}
        activeKey={active?.key ?? ''}
        onSelect={select}
        {...(__DEV__ ? { onLongPress: () => router.push('/gallery') } : {})}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({ slot: { flex: 1 } });
