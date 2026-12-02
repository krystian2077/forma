import { fireEvent, render, screen } from '@testing-library/react-native';

import { LineChart } from './LineChart';

const VALUES = [40, 42.5, 45];

it('VoiceOver steps through the points and the last one is read first', async () => {
  await render(
    <LineChart
      values={VALUES}
      labels={[]}
      accessibilityLabel="Przysiad"
      describe={(index) => `${VALUES[index]} kg`}
    />,
  );
  const chart = screen.getByRole('adjustable', { name: 'Przysiad' });
  expect(chart.props['accessibilityValue']).toEqual({ text: '45 kg' });
  await fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  await fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  await fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(screen.getByRole('adjustable').props['accessibilityValue']).toEqual({ text: '40 kg' });
  await fireEvent(chart, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(screen.getByRole('adjustable').props['accessibilityValue']).toEqual({ text: '42.5 kg' });
});

it('without anything to read it is a picture', async () => {
  await render(<LineChart values={VALUES} labels={[]} accessibilityLabel="Waga" />);
  expect(screen.getByRole('image', { name: 'Waga' })).toBeTruthy();
});
