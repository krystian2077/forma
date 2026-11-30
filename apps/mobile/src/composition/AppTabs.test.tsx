import { act } from '@testing-library/react-native';
import { usePathname, useRouter } from 'expo-router';

import { setUp } from '@/features/workout/testing/setUpWorkout';

import { AppTabs } from './AppTabs';
import { show } from './testing/showWorkout';

jest.mock('expo-crypto', () => ({}));
jest.mock('expo-router', () => ({ usePathname: jest.fn(), useRouter: jest.fn() }));
jest.mock('expo-router/ui', () => ({
  Tabs: 'Tabs',
  TabList: 'TabList',
  TabSlot: 'TabSlot',
  TabTrigger: 'TabTrigger',
}));
jest.mock('@/ui/TabBar', () => ({ TabBar: 'TabBar' }));

it('supplements have a tab only as long as their module is on', async () => {
  jest.mocked(usePathname).mockReturnValue('/');
  jest.mocked(useRouter).mockReturnValue({} as ReturnType<typeof useRouter>);
  const { container, modules } = await show(setUp(), <AppTabs />);
  const tabs = () =>
    container
      .queryAll(({ type }) => type === 'TabBar')[0]
      ?.props['items'].map(({ label }: { label: string }) => label);
  expect(tabs()).toEqual(['Trening', 'Plan', 'Historia']);
  await act(async () => modules.setOn('supplements', true));
  expect(tabs()).toEqual(['Trening', 'Plan', 'Historia', 'Suplementy']);
});
