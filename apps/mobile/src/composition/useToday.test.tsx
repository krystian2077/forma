import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ContainerProvider } from './ContainerProvider';
import { container } from './testing/showWorkout';
import { useToday } from './useToday';

jest.mock('expo-crypto', () => ({}));

const Page = () => <Text>{useToday().toString()}</Text>;

it('a new day begins at midnight, also when nobody leaves the app', async () => {
  jest.useFakeTimers({ doNotFake: ['performance'] });
  let now = new Date(2026, 10, 30, 23, 59, 0).getTime();
  jest.spyOn(container.clock, 'now').mockImplementation(() => new Date(now));
  await render(
    <ContainerProvider container={container}>
      <Page />
    </ContainerProvider>,
  );
  const pass = (seconds: number) =>
    act(async () => {
      now += seconds * 1000;
      jest.advanceTimersByTime(seconds * 1000);
    });
  await pass(30);
  expect(screen.getByText('2026-11-30')).toBeTruthy();
  await pass(40);
  expect(screen.getByText('2026-12-01')).toBeTruthy();
  await pass(86_400);
  expect(screen.getByText('2026-12-02')).toBeTruthy();
  jest.useRealTimers();
});
